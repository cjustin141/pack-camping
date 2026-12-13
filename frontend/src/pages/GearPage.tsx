type GearItem = {
  id: number
  name: string
  category: string
}

const sampleGear: GearItem[] = [
  { id: 1, name: 'Two-person tent', category: 'Shelter' },
  { id: 2, name: 'Sleeping bag', category: 'Sleep system' },
  { id: 3, name: 'Camp stove', category: 'Cooking' },
  { id: 4, name: 'Headlamp', category: 'Lighting' },
  { id: 5, name: 'Headlamp', category: 'Lighting' },
]

function GearList({ items }: { items: GearItem[] }) {
  if (items.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-stone-300 px-5 py-8 text-center text-stone-600">
        Your gear list is empty.
      </p>
    )
  }

  return (
    <ul role="list" className="divide-y divide-stone-200 rounded-xl border border-stone-200">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
        >
          <span className="min-w-0 font-medium wrap-break-word">{item.name}</span>
          <span className="min-w-0 text-sm wrap-break-word text-stone-600">{item.category}</span>
        </li>
      ))}
    </ul>
  )
}

export default function GearPage() {
  return (
    <>
      <h1 className="mb-6">Gear</h1>
      <GearList items={sampleGear} />
    </>
  )
}
