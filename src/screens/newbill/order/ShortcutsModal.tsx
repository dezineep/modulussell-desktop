// 03s Keyboard shortcuts (Figma 5607:56067): opened with "?" anywhere in New Order.
import Kbd from '../../../components/ui/Kbd'
import { Modal, ModalHeader, useKeys } from '../parts'

type Item = [keys: string[], label: string]
// matches the global keys in App.tsx and Sidebar.tsx: single keys work outside text fields, Alt + key works everywhere
const ANYWHERE: Item[] = [
  [['B'], 'New order · or Alt N'], [['S'], 'Scan item · or Alt S'], [['Q'], 'Quick bill · or Alt Q'], [['1 … 9'], 'Open a sidebar page'], [['Alt', 'W'], 'Switch store'],
  [['C'], 'Calculator, on Home'], [['Ctrl', 'B'], 'Connect phone scanner'], [['/'], 'Search this page'], [['Alt', '+'], 'New product'], [['Alt', 'U'], 'New customer'], [['Alt', 'E'], 'New expense'], [['?'], 'This list'], [['Ctrl', '/'], 'Show or hide shortcuts'],
]
const ORDER: Item[] = [
  [[','], 'Narrow options: polo, s, maroon'], [['Alt', '[', ']'], 'Previous / next category'], [['Shift', '↑', '↓'], 'Previous / next sub-category'], [['Shift', '←', '→'], 'Hide / show sub-categories'], [['↑', '↓'], 'Move'], [['Enter'], 'Add to bill'], [['←', '→'], 'Change qty (or + −)'], [['Space'], 'Pick from a stock batch'], [['Alt', 'V'], 'List or grid'], [['Alt', 'C'], 'Clear product, or deselect the search box'],
]
// bill-side keys sit under New order so both columns are about the same height
const BILL: Item[] = [
  [['Tab'], 'Bill ⇄ products'], [['E'], 'Edit price of the picked item'], [['Del'], 'Remove the picked bill line'], [['Alt', 'H'], 'Hold'], [['Alt', 'O'], 'Orders on hold'], [['Ctrl', 'Enter'], 'Checkout'], [['Esc'], 'Clear text, or go back'],
]

function Col({ title, items }: { title: string; items: Item[] }) {
  return (
    <div className="flex w-full flex-col">
      <p className="pb-[8px] text-body-medium font-medium leading-[17px] text-default">{title}</p>
      {items.map(([k, l]) => (
        <div key={l} className="flex h-[36px] shrink-0 items-center justify-between border-b border-dashed border-default">
          <span className="text-body-medium text-label">{l}</span>
          <span className="flex gap-[4px]">{k.map(x => <Kbd key={x}>{x}</Kbd>)}</span>
        </div>
      ))}
    </div>
  )
}

export default function ShortcutsModal({ onClose }: { onClose: () => void }) {
  useKeys({ Escape: onClose, '?': onClose })
  return (
    // two balanced columns keep it short enough for a 1366×768 window
    <Modal width={880} gap={16} onClose={onClose} className="!p-[24px]">
      <ModalHeader title="Keyboard shortcuts" subtitle="Work the whole app without a mouse. None of these clash with Chrome, Edge or Windows keys." onClose={onClose} />
      <div data-keep-kbd className="flex min-h-0 w-full flex-[0_1_auto] gap-[24px] overflow-y-auto slim-scrollbar edge-bar">
        <div className="flex min-w-0 flex-1 flex-col"><Col title="Anywhere" items={ANYWHERE} /></div>
        <div className="flex min-w-0 flex-1 flex-col gap-[16px]"><Col title="New order" items={ORDER} /><Col title="Bill & checkout" items={BILL} /></div>
      </div>
      <p className="w-full shrink-0 rounded-[16px] bg-neutral-30 p-[16px] text-body-small-plus leading-[18px] text-neutral-700">
        Not used, because the browser or system owns them: Ctrl + N / T / W / P / S / F / L / R / D / H / J, function keys (F1–F12), Alt + F / E / D / Home
      </p>
    </Modal>
  )
}
