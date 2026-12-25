import type { PiletApi } from 'shell'

let api: PiletApi

// Called first in setup(), so code outside React can use Piral's events.
export function setPiletApi(app: PiletApi) {
  api = app
}

export function getPiletApi(): PiletApi {
  return api
}
