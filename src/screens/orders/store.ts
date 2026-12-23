// Today's orders, shared by Orders, Home and Reports. GET /orders?channel=…
import { createStore } from '../../data/store'
import { ONLINE_ORDERS, ORDERS } from './data'

export const counterOrders = createStore(ORDERS)
export const onlineOrders = createStore(ONLINE_ORDERS)
