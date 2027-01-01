import { defineEventHandler, setResponseHeader } from 'h3'
import { okResponse } from '../../../../utils/api-response'
import { listActiveTemplates } from '../../../../services/public/template-service'

/** GET /api/v1/public/templates — template aktif untuk katalog. */
export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'cache-control', 'no-store')
  return okResponse({ items: await listActiveTemplates() })
})
