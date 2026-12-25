// Orders page (#/orders): Online tab (05 · Figma 3157:28103, default) and Offline tab (06 · 3157:28962).
// Each tab owns its filters, selection and pop-ups; the order lists are shared (./store), so edits and new bills show everywhere.
import { useMemo, useState } from 'react'
import { Stage } from '../../nav'
import { Toolbar, type Channel } from './OrdersViews'
import OnlineOrders from './OnlineOrders'
import OfflineOrders from './OfflineOrders'
import { counterOrders, onlineOrders } from './store'
import { exportOffline, exportOnline } from './sheet'
import { searchOrders } from './search'

export default function Orders() {
  const [channel, setChannel] = useState<Channel>(() => (!onlineOrders.get().length && counterOrders.get().length ? 'Offline' : 'Online'))
  const [query, setQuery] = useState('') // stays when the tab changes, so the same order can be looked for in both
  const online = onlineOrders.use()
  const offline = counterOrders.use()
  const onlineFound = useMemo(() => searchOrders(online, query), [online, query])
  const offlineFound = useMemo(() => searchOrders(offline, query), [offline, query])
  const toolbar = <Toolbar tabsOnly={!(channel === 'Online' ? online : offline).length} channel={channel} onChannel={setChannel} query={query} onQuery={setQuery}
    onExport={() => (channel === 'Online' ? exportOnline(onlineFound) : exportOffline(offlineFound))} />

  return (
    <Stage height={1032}>
      {channel === 'Online'
        ? <OnlineOrders orders={online} found={onlineFound} query={query} setOrders={onlineOrders.set} toolbar={toolbar} />
        : <OfflineOrders orders={offline} found={offlineFound} query={query} toolbar={toolbar} />}
    </Stage>
  )
}
