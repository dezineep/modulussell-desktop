// Thin adapter over the shared global useTableKeys hook for Orders lists.
import { useTableKeys } from '../../components/ui/useTableKeys'

export function useRowKeys<T extends { id: string }>({ rows, onOpen, onToggle, onToggleAll, blocked, selectedCount }: {
  rows: T[]; onOpen: (row: T) => void; onToggle?: (id: string) => void; onToggleAll?: () => void; blocked?: boolean; selectedCount?: number
}) {
  return useTableKeys({ rows, onOpen, onToggle, onToggleAll, blocked, selectedCount }).cursor
}
