// Today's orders, shared by Orders, Home and Reports. GET /orders?channel=…
import { createStore } from '../../data/store'
import { SAMPLE_ORDERS } from '../reports/sample'

export const counterOrders = createStore(SAMPLE_ORDERS.counter)
export const onlineOrders = createStore(SAMPLE_ORDERS.online)
