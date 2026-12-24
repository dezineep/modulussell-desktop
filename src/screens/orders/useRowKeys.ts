// Thin adapter over the shared global useTableKeys hook for Orders lists.
import { useTableKeys } from '../../components/ui/useTableKeys'
import type { Paging } from '../../components/ui/usePages'

export function useRowKeys<T extends { id: string }>({ rows, onOpen, onToggle, onToggleAll, blocked, selectedCount, paging }: {
  rows: T[]; onOpen: (row: T) => void; onToggle?: (id: string) => void; onToggleAll?: () => void; blocked?: boolean; selectedCount?: number; paging?: Paging
}) {
  return useTableKeys({ rows, onOpen, onToggle, onToggleAll, blocked, selectedCount, paging }).cursor
}
