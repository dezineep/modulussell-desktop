// First step: how it works, the drop box and the columns that can be read. Figma 8b–8e (6031:164305).
import { GuideArt } from './art'
import { MAX_MB } from './readFile'
import DottedLine from '../../../components/ui/DottedLine'

const STEPS = [
  ['Fill your list', 'One Excel or CSV file with every detail, one product in each row.'],
  ['Drop the file here', 'We read the names, prices, stock and photos for you.'],
  ['Check and add', 'Change anything on the screen, then add all of them at once.'],
]
const COLUMNS: [title: string, example: string, needed?: boolean][] = [
  ['Product name', 'Butter Cookies', true], ['MRP', '120', true], ['Purchase price', '90'], ['Discount', '10%'], ['Stock in hand', '24, 12'], ['Unit', 'Pack'],
  ['Barcode', '8901234500017'], ['Category', 'Bakery & Biscuits'], ['Sub-category', 'Cookies'], ['Variants', 'Weight: 200 g, 400 g'], ['Photo', 'Picture'],
]

export type Say = { title: string; detail: string; bad?: boolean }

export default function UploadStep({ limit, say, over, onBrowse }: { /** products taken in one go */ limit: number; /** a problem with the file, or a file too long for one go */ say: Say | null; /** a file is held over the sheet */ over: boolean; onBrowse: () => void }) {
  return (
    <div className="flex min-h-full w-full flex-1 flex-col gap-[24px]">
      <div className="flex w-full shrink-0 flex-col items-center gap-[16px]">
        <GuideArt />
        <ol className="grid w-full max-w-[1024px] grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex flex-col items-center gap-[4px] px-[32px]">
              <p className="flex items-center gap-[8px] text-body-large font-medium leading-[1.3] text-ink">
                <span className="xl-step flex size-[24px] shrink-0 items-center justify-center rounded-full bg-brand/10 text-body-small text-brand" style={{ animationDelay: `${i * 2 - 6}s` }}>{i + 1}</span>
                {title}
              </p>
              <p className="text-center text-body-small-plus leading-[1.3] text-tertiary">{text}</p>
            </li>
          ))}
        </ol>
      </div>
      <button type="button" onClick={onBrowse}
        className={`flex min-h-[136px] w-full flex-1 flex-col items-center justify-center gap-[8px] rounded-[16px] border-2 bg-surface p-[16px] outline-none transition-colors hover:border-brand focus-visible:border-brand ${over ? 'border-brand' : `border-dashed ${say?.bad ? 'border-danger' : 'border-strong'}`}`}>
        <span className="flex size-[44px] items-center justify-center rounded-full bg-brand/5"><img alt="" src="/icons/file-upload.svg" className="size-[24px]" /></span>
        <span role="status" className="flex flex-col items-center gap-[4px] text-center">
          {over ? <span className="text-body-large font-medium leading-[1.3]">Let go to add this file</span>
            : say ? <><span className={`text-body-large font-medium leading-[1.3] ${say.bad ? 'text-danger' : 'text-ink'}`}>{say.title}</span><span className="text-body-small-plus leading-[1.3] text-tertiary">{say.detail}</span></>
            : <><span className="text-body-large font-medium leading-[1.3]">Drop your file here, or <span className="text-brand">browse</span></span><span className="text-body-small-plus leading-[1.3] text-tertiary">Excel (.xlsx) or CSV · up to {limit} products · up to {MAX_MB} MB</span></>}
        </span>
      </button>
      <div className="flex w-full shrink-0 flex-col gap-[8px]">
        <div className="flex items-center justify-between gap-[16px]">
          <p className="text-body-medium font-medium text-secondary">Columns we can read</p>
          <p className="text-body-small text-tertiary">Only product name and MRP are needed. Any order is fine.</p>
        </div>
        <div className="w-full rounded-[12px] border border-default px-[8px] text-body-small leading-[16px]">
          <table className="w-full text-left">
            <thead><tr>{COLUMNS.map(([title, , needed]) => <th key={title} className="p-[8px] align-bottom font-medium text-secondary">{title}{needed && <span className="text-danger"> *</span>}</th>)}</tr></thead>
            <tbody>
              <tr><td colSpan={COLUMNS.length}><DottedLine /></td></tr>
              <tr>{COLUMNS.map(([title, example]) => <td key={title} className="p-[8px] align-top text-primary">{example}</td>)}</tr>
            </tbody>
          </table>
        </div>
        <p className="text-body-small leading-[16px] text-tertiary">Also read: brand, HSN code, GST, low stock alert, minimum sell quantity, batch no., expiry date, description</p>
      </div>
    </div>
  )
}
