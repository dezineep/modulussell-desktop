// Orders page (#/orders): Online tab (05 · Figma 3157:28103, default) and Offline tab (06 · 3157:28962).
// Each tab owns its filters, selection and pop-ups; the order lists live here so edits survive tab switches.
import { useState } from 'react'
import { Stage } from '../../nav'
import Sidebar from '../../components/Sidebar'
import { Toolbar, type Channel } from './OrdersViews'
import OnlineOrders from './OnlineOrders'
import OfflineOrders from './OfflineOrders'
import { ONLINE_ORDERS, ORDERS } from './data'
import { exportOffline, exportOnline } from './sheet'

export default function Orders() {
  const [channel, setChannel] = useState<Channel>('Online')
  const [online, setOnline] = useState(ONLINE_ORDERS)
  const [offline, setOffline] = useState(ORDERS)
  const toolbar = <Toolbar channel={channel} onChannel={setChannel} onExport={() => (channel === 'Online' ? exportOnline(online) : exportOffline(offline))} />

  return (
    <Stage height={1032}>
      <Sidebar />
      {channel === 'Online'
        ? <OnlineOrders orders={online} setOrders={setOnline} toolbar={toolbar} />
        : <OfflineOrders orders={offline} setOrders={setOffline} toolbar={toolbar} />}
    </Stage>
  )
}
