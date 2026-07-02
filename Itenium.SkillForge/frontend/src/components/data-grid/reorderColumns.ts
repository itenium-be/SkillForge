export function reorderColumns(columnOrder: string[], activeId: string, overId: string): string[] {
  if (activeId === overId) {
    return columnOrder;
  }

  const oldIndex = columnOrder.indexOf(activeId);
  const newIndex = columnOrder.indexOf(overId);
  if (oldIndex === -1 || newIndex === -1) {
    return columnOrder;
  }

  const next = [...columnOrder];
  next.splice(oldIndex, 1);
  next.splice(newIndex, 0, activeId);
  return next;
}
