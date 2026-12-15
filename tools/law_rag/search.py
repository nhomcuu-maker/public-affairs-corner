"""Command-line semantic search with grounded citations from the ingested documents.
Does not assert legal validity, and does not generate model answers.

Answer-mode safety: `--only-verified` is enabled by default (`--no-only-verified`
to inspect unverified chunks). On the current repository dataset where 100% of
chunks have `verified=false`, default answer mode returns an empty result set —
this is intentional.
"""
import argparse,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
def main():
 p=argparse.ArgumentParser(
  description='Semantic search over ChromaDB. --only-verified is enabled by default (returns empty on current 100% verified=false dataset unless --no-only-verified is passed).'
 )
 p.add_argument('question');p.add_argument('--domain',choices=['LEGAL','ADMIN']);p.add_argument('--topic');p.add_argument('--limit',type=int,default=5)
 p.add_argument('--only-verified',action=argparse.BooleanOptionalAction,default=True,help='Return only chunks with verified=true (default: enabled for answer mode; pass --no-only-verified to inspect unverified chunks).')
 args=p.parse_args()
 import chromadb
 from sentence_transformers import SentenceTransformer
 db=ROOT/'data'/'law_rag'/'chroma';collection=chromadb.PersistentClient(path=str(db)).get_collection('gds_legal_v1')
 try:model=SentenceTransformer('sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2',local_files_only=True)
 except Exception:model=SentenceTransformer('sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2')
 where={}
 if args.domain:where['domain']=args.domain
 if args.topic:where['topic']=args.topic
 if args.only_verified:where['verified']=True
 if len(where)>1:where={'$and':[{k:v} for k,v in where.items()]}
 q={'query_embeddings':[model.encode(args.question,normalize_embeddings=True).tolist()], 'n_results':max(1,min(20,args.limit))}
 if where:q['where']=where
 try:res=collection.query(**q)
 except Exception:return
 for meta,doc,dist in zip((res.get('metadatas') or [[]])[0],(res.get('documents') or [[]])[0],(res.get('distances') or [[]])[0]):
  is_verified=bool((meta or {}).get('verified',False))
  if args.only_verified and not is_verified:continue
  print(json.dumps({'title':meta['title'],'topic':meta['topic'],'source_url':meta['url'],'score_distance':dist,'verified':is_verified,'excerpt':doc[:700]},ensure_ascii=False))
if __name__=='__main__':main()
