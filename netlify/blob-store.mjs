// Kitchen storage on Netlify Blobs. Each blob holds {version, data}; writes are conditional on the
// ETag read earlier, so two cooks tapping at once can never overwrite each other's change.
export function blobStore(store){
 return {
  async get(id){
   const hit=await store.getWithMetadata(id,{type:'json'})
   return hit&&{id,version:hit.data.version,data:hit.data.data,etag:hit.etag}
  },
  async insert(id,data){await store.setJSON(id,{version:0,data},{onlyIfNew:true})},
  async update(row,data){return (await store.setJSON(row.id,{version:row.version+1,data},{onlyIfMatch:row.etag})).modified},
  async purge(cutoff){
   const {blobs}=await store.list()
   await Promise.all(blobs.filter(({key})=>parseInt(key.split('-')[0],36)<cutoff).map(({key})=>store.delete(key)))
  }
 }
}
