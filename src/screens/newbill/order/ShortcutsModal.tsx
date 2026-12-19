// 03s Keyboard shortcuts (Figma 5607:56067): opened with "?" anywhere in New Order.
import Kbd from '../../../components/ui/Kbd'
import { Modal, ModalHeader, useKeys } from '../parts'

type Item = [keys: string[], label: string]
const ANYWHERE: Item[] = [[['F2'], 'New order'], [['F4'], 'Scan item'], [['F8'], 'Quick bill'], [['/'], 'Search'], [['Alt', '1…7'], 'Go to a page'], [['Alt', '+'], 'New product'], [['?'], 'This list'], [['Ctrl', '/'], 'Keyboard or mouse mode']]
const ORDER: Item[] = [
  [[','], 'Narrow options: polo, s, maroon'], [['Alt', '[', ']'], 'Previous / next category'], [['↑', '↓'], 'Move'], [['Enter'], 'Add to bill'], [['←', '→'], 'Change qty (or + −)'], [['Space'], 'Pick from a stock batch'], [['Alt', 'V'], 'List or grid'],
  [['Tab'], 'Bill ⇄ products'], [['Alt', 'C'], 'Clear product, or deselect the search box'], [['/'], 'Back to search'], [['Alt', '+'], 'New product'], [['Del'], 'Remove the picked bill line'], [['Alt', 'H'], 'Hold'], [['Alt', 'O'], 'Orders on hold'], [['Enter'], 'Checkout, once the picked item is in the bill or the box is empty (Ctrl Enter also works)'], [['Esc'], 'Clear options, then text, then back'],
]

function Col({ title, items }: { title: string; items: Item[] }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-[8px]">
      <p className="text-[14px] font-medium leading-[17px] text-[#2b2b2b]">{title}</p>
      {items.map(([k, l]) => (
        <div key={l} className="flex h-[32px] items-center justify-between border-b border-[#e4e4e4]">
          <span className="text-[14px] text-[#424242]">{l}</span>
          <span className="flex gap-[4px]">{k.map(x => <Kbd key={x}>{x}</Kbd>)}</span>
        </div>
      ))}
    </div>
  )
}

export default function ShortcutsModal({ onClose }: { onClose: () => void }) {
  useKeys({ Escape: onClose, '?': onClose })
  return (
    <Modal width={880} gap={24} onClose={onClose}>
      <ModalHeader title="Keyboard shortcuts" subtitle="Work the whole app without a mouse. None of these clash with Chrome, Edge or Windows keys." onClose={onClose} />
      <div data-keep-kbd className="flex w-full gap-[24px]">
        <Col title="Anywhere" items={ANYWHERE} />
        <Col title="New order" items={ORDER} />
      </div>
      <p className="w-full rounded-[16px] bg-[#f7f7fb] p-[16px] text-[13px] leading-[18px] text-[#5f5f5f]">
        Not used, because the browser owns them: Ctrl + N / T / W / P / S / F / L / R / D / H / J, F1, F3, F5, F6, F7, F10, F11, F12, Alt + F / E / D / Home
      </p>
    </Modal>
  )
}
