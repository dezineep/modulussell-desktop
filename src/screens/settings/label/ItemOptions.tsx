// The settings of one label detail, shown inside its row (mobile BC2b–BC2i).
import Stepper from '../../../components/ui/Stepper'
import TabSwitcher from '../../../components/ui/TabSwitcher'
import Toggle from '../../../components/ui/Toggle'
import { TextField } from '../../../components/ui/Field'
import { Row } from './parts'
import { BATCH_ITEMS, DATE_STYLES, type LabelContent, type LabelItem, type LabelItemKey } from './labelData'
import { resize, withItem, type LabelDraft } from './useLabelDraft'

type TextBox = { label: string; placeholder?: string; max: number; note?: string }
const TEXT: Partial<Record<LabelItemKey, TextBox>> = {
  storeName: { label: 'Name on the label', max: 24, note: 'A short name prints bigger. Bills keep the full name.' },
  batchNo: { label: 'Words before the batch number', placeholder: 'e.g. Batch', max: 16 },
  mfgDate: { label: 'Words before the date', placeholder: 'e.g. Mfg', max: 16 },
  packedOn: { label: 'Words before the date', placeholder: 'e.g. Pkd', max: 16 },
  bestBefore: { label: 'Words before the date', placeholder: 'e.g. Exp or Best before', max: 16 },
  fssai: { label: 'Licence number', placeholder: '14 digits', max: 14 },
  customText: { label: 'Text to print', placeholder: 'e.g. No exchange · Thank you', max: 40 },
}
const NO_WIDTH: LabelItemKey[] = ['logo', 'price', 'vegMark', 'netQty', 'productCode', ...BATCH_ITEMS]

export default function ItemOptions({ item: it, draft, content, onPickLogo }: { item: LabelItem; draft: LabelDraft; content: LabelContent; onPickLogo: () => void }) {
  const { design: d, change } = draft
  const set = (p: Partial<LabelItem>, key = '') => change(x => withItem(x, it.id, p), key && `${it.id}-${key}`)
  const flag = (key: 'showSelling' | 'showMrp' | 'inclTax' | 'savings' | 'showVariant' | 'showNumber' | 'bold') => <Toggle on={it[key]} onChange={v => set({ [key]: v })} />
  const box = TEXT[it.id], isDate = it.id !== 'batchNo' && BATCH_ITEMS.includes(it.id)
  const moved = [it.x && `${Math.abs(it.x)} mm ${it.x < 0 ? 'left' : 'right'}`, it.y && `${Math.abs(it.y)} mm ${it.y < 0 ? 'up' : 'down'}`].filter(Boolean).join(', ')

  return (
    <>
      {it.id === 'logo' && (
        <Row title="Which logo" sub={d.logoSrc === 'own' ? 'Prints in black and white' : content.billLogo ? 'The one on your bills' : 'Add your own to print one'}>
          <div className="flex items-center gap-[16px]">
            {d.logoSrc === 'own' && <button type="button" onClick={onPickLogo} className="text-[14px] font-medium text-[#261f8e] hover:underline">{d.ownLogo ? 'Change' : 'Upload'}</button>}
            <TabSwitcher tabs={['bill', 'own'] as const} value={d.logoSrc} label={v => (v === 'bill' ? 'Same as bill' : 'Own logo')} className="w-[232px]"
              onChange={v => { change(x => ({ ...x, logoSrc: v })); if (v === 'own' && !d.ownLogo) onPickLogo() }} />
          </div>
        </Row>
      )}
      {box && (
        <div className="flex flex-col gap-[4px]">
          <p className="text-[14px] font-medium leading-[1.2] text-[#646464]">{box.label}</p>
          <TextField value={it.text} placeholder={box.placeholder ?? content.storeName} onChange={v => set({ text: (it.id === 'fssai' ? v.replace(/\D/g, '') : v).slice(0, box.max) }, 'text')} inputProps={{ 'aria-label': box.label }} />
          {box.note && <p className="text-[12px] leading-[1.4] text-[#757575]">{box.note}</p>}
        </div>
      )}
      {it.id === 'price' && <>
        <Row title="Selling price">{flag('showSelling')}</Row>
        <Row title="MRP">{flag('showMrp')}</Row>
        <Row title="Incl. of all taxes" sub="Needed under the MRP on packed goods">{flag('inclTax')}</Row>
        <Row title="Show savings" sub="Adds how much is saved on the MRP">{flag('savings')}</Row>
      </>}
      {isDate && (
        <Row title="Date style">
          <TabSwitcher tabs={DATE_STYLES} value={it.dateStyle} onChange={v => set({ dateStyle: v })} className="w-[296px]" />
        </Row>
      )}
      {it.id === 'bestBefore' && (
        <Row title="If the batch has no date" sub={it.days ? 'Counted from the day you print' : 'Nothing is printed'}>
          <Stepper label="days until expiry" value={it.days ? `${it.days} ${it.days === 1 ? 'day' : 'days'}` : 'Leave out'} onMinus={() => set({ days: Math.max(0, it.days - 1) }, 'days')} onPlus={() => set({ days: Math.min(730, it.days + 1) }, 'days')} />
        </Row>
      )}
      <Row title={it.id === 'barcode' ? 'Bar height' : it.id === 'logo' ? 'Size' : 'Text size'}>
        <Stepper label="size" value={`${it.sizePct}%`} onMinus={() => change(x => resize(x, it.id, -5), `${it.id}-size`)} onPlus={() => change(x => resize(x, it.id, 5), `${it.id}-size`)} />
      </Row>
      {!NO_WIDTH.includes(it.id) && (
        <Row title="Width" sub={it.id === 'barcode' ? 'Too thin may not scan' : 'Longer text goes to the next line'}>
          <Stepper label="width" value={`${it.widthPct}%`} onMinus={() => set({ widthPct: Math.max(40, it.widthPct - 5) }, 'width')} onPlus={() => set({ widthPct: Math.min(100, it.widthPct + 5) }, 'width')} />
        </Row>
      )}
      {it.id === 'productName' && <>
        <Row title="Most lines" sub="A longer name ends with …">
          <TabSwitcher tabs={['1', '2'] as const} value={String(it.maxLines) as '1' | '2'} label={v => (v === '1' ? '1 line' : '2 lines')} onChange={v => set({ maxLines: v === '1' ? 1 : 2 })} className="w-[232px]" />
        </Row>
        <Row title="Add the variant" sub="e.g. T-shirt M · Black">{flag('showVariant')}</Row>
      </>}
      {it.id === 'barcode'
        ? <Row title="Number under the bars">{flag('showNumber')}</Row>
        : it.id !== 'logo' && <Row title="Thick letters" sub="Easier to read on sticker paper">{flag('bold')}</Row>}
      <Row title="Side">
        <TabSwitcher tabs={['left', 'center', 'right'] as const} value={it.align} onChange={v => set({ align: v })} className="w-[232px]"
          label={a => (a === 'left' ? 'Left' : a === 'right' ? 'Right' : 'Middle')} />
      </Row>
      {moved && (
        <Row title="Moved" sub={moved}>
          <button type="button" onClick={() => set({ x: 0, y: 0 })} className="text-[14px] font-medium text-[#261f8e] hover:underline">Put back</button>
        </Row>
      )}
    </>
  )
}
