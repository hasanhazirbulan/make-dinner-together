import {getStore} from '@netlify/blobs'
import worker from '../../worker/index.js'
import {blobStore} from '../blob-store.mjs'

// Strong consistency so a cook's next poll always sees the write that was just made.
export default request=>worker.fetch(request,{STORE:blobStore(getStore({name:'kitchens',consistency:'strong'}))})
export const config={path:['/','/*']}
