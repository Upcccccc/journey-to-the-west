"""Validate a research draft and export local JSON/Markdown. No network or code execution."""
import argparse, json, math, re
from pathlib import Path
from urllib.parse import urlsplit

def require(condition, message):
    if not condition:
        raise ValueError(message)

def text(value):
    return isinstance(value, str) and bool(value.strip())

def url(value):
    parsed = urlsplit(value) if isinstance(value, str) else None
    return bool(parsed and parsed.scheme == 'https' and parsed.hostname and not parsed.username and not parsed.password)

def validate(data):
    require(isinstance(data, dict), 'record must be an object')
    required = {'schema_version','id','title','question','authors','summary','next_step','experiments'}
    require(required <= data.keys(), 'missing required fields: '+', '.join(sorted(required-data.keys())))
    require(not (data.keys()-required-{'source_links','discussion_url'}), 'unsupported top-level field')
    require(type(data['schema_version']) is int and data['schema_version'] == 1, 'unsupported schema version')
    require(isinstance(data['id'],str) and re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',data['id']), 'id must be a lowercase slug')
    for key in ['title','question','summary','next_step']: require(text(data[key]), f'{key} must contain text')
    require(isinstance(data['authors'],list) and data['authors'], 'at least one author is required')
    for author in data['authors']:
        require(isinstance(author,dict) and text(author.get('name')), 'author name required')
        require(not author.keys()-{'name','url'}, 'unsupported author field')
        if 'url' in author: require(url(author['url']), 'author URL must be HTTPS')
    require(isinstance(data.get('source_links',[]),list), 'source_links must be a list')
    for value in data.get('source_links',[]): require(url(value), 'source URL must be HTTPS')
    if data.get('discussion_url'): require(url(data['discussion_url']), 'discussion URL must be HTTPS')
    require(isinstance(data['experiments'],list), 'experiments must be a list')
    ids=[]
    for exp in data['experiments']:
        require(isinstance(exp,dict) and set(exp)=={'id','parent_ids','change','status','finding','limitations','metrics'}, 'experiment fields must match contract')
        require(isinstance(exp['id'],str) and re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',exp['id']), 'invalid experiment id')
        ids.append(exp['id'])
        require(exp['status'] in ['proposed','running','completed','failed'], 'invalid execution status')
        for key in ['change','finding','limitations']: require(text(exp[key]), f'experiment {key} required')
        require(isinstance(exp['parent_ids'],list) and all(isinstance(x,str) for x in exp['parent_ids']), 'invalid parent IDs')
        require(isinstance(exp['metrics'],list), 'metrics must be a list')
        require(exp['status']!='proposed' or not exp['metrics'], 'proposed experiments cannot report measured metrics')
        for metric in exp['metrics']:
            require(isinstance(metric,dict) and set(metric)=={'name','value','unit','direction','evidence_url'}, 'metric fields must match contract')
            require(text(metric['name']) and text(metric['unit']), 'metric name and unit required')
            require(type(metric['value']) in (int,float) and math.isfinite(metric['value']), 'metric value must be finite numeric data')
            require(metric['direction'] in ['lower','higher','descriptive'], 'invalid metric direction')
            require(url(metric['evidence_url']), 'metric evidence must link to HTTPS source')
    require(len(ids)==len(set(ids)), 'duplicate experiment IDs')
    graph={e['id']:e['parent_ids'] for e in data['experiments']}
    def visit(node,stack):
        require(node in graph, 'missing parent experiment: '+node)
        require(node not in stack, 'cycle in experiment parents')
        for parent in graph[node]: visit(parent,stack|{node})
    for node in ids: visit(node,set())

def markdown(data):
    lines=['# '+data['title'],'', 'Authors: '+', '.join(a['name'] for a in data['authors']),'','## Question','',data['question'],'','## Current finding','',data['summary'],'']
    for exp in data['experiments']:
        lines += ['## '+exp['id'],'','Status: '+exp['status'],'','Change: '+exp['change'],'','Finding: '+exp['finding'],'','Limitations: '+exp['limitations'],'']
        for m in exp['metrics']: lines += [f'- {m["name"]}: {m["value"]} {m["unit"]} ({m["direction"]}); evidence: {m["evidence_url"]}']
        lines.append('')
    lines += ['## Next step','',data['next_step'],'','## Sources','']+data.get('source_links',[])
    return '\n'.join(lines)+'\n'

def main():
    parser=argparse.ArgumentParser();parser.add_argument('record',type=Path);parser.add_argument('--output',type=Path);parser.add_argument('--check',action='store_true');args=parser.parse_args()
    data=json.loads(args.record.read_text());validate(data)
    if args.check: print('Valid draft; scientific claims still need review.');return
    require(args.output is not None,'provide --check or --output')
    args.output.mkdir(parents=True,exist_ok=False)
    (args.output/'record.json').write_text(json.dumps(data,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
    (args.output/'README.md').write_text(markdown(data))
    print('Draft exported locally. No PR, Discord message or deployment created.')

if __name__=='__main__':
    try: main()
    except (ValueError,OSError) as error: raise SystemExit(str(error))
