import { useState } from 'react'
import Button from '../../components/ui/Button'
import Chip, { ChipRow } from '../../components/ui/Chip'
import ItemCard from '../../components/ui/ItemCard'
import Logo from '../../components/ui/Logo'
import SearchBar from '../../components/ui/SearchBar'
import {
  CameraIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  CloseIcon,
  FilterIcon,
  PlusIcon,
  SearchIcon,
  SparkleIcon,
  UserIcon,
} from '../../components/ui/icons'

/**
 * /dev/style (development only, never in the live site): every Phase 9 building block on one page,
 * to check them side by side in light and dark mode.
 */
export default function StyleGuidePage() {
  const [chip, setChip] = useState('All')
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState(true)
  const chips = ['All', 'Tops', 'Bottoms', 'Dresses', 'Outerwear', 'Accessories', 'Shoes', 'Other']

  return (
    <div className="flex flex-col gap-10 pb-20">
      <section className="flex flex-wrap items-end gap-10">
        <Logo className="h-16" />
        <Logo className="h-10" />
        <h1 className="text-brand text-5xl font-bold sm:text-6xl">Welcome back, Jessica!</h1>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-3xl font-bold">Search and chips</h2>
        <SearchBar value={query} onChange={setQuery} label="Search your wardrobe" onFilterClick={() => {}} activeFilters={2} />
        <ChipRow label="Category">
          {chips.map((c) => (
            <Chip key={c} selected={chip === c} onClick={() => setChip(c)}>
              {c}
            </Chip>
          ))}
        </ChipRow>
        <p className="text-sm text-gray-500">4 items</p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-3xl font-bold">Cards</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <ItemCard title="Funnel Neck Sweater" to="#">
            <Placeholder />
          </ItemCard>
          <ItemCard title="Mid Wash Jeans" onClick={() => setPicked((p) => !p)} selected={picked}>
            <Placeholder />
          </ItemCard>
          <ItemCard title="Fur Coat" onClick={() => {}} selected={false}>
            <Placeholder />
          </ItemCard>
          <ItemCard title="A very long item name that will not fit">
            <Placeholder />
          </ItemCard>
        </div>
      </section>

      <section className="flex flex-wrap items-center gap-4">
        <Button variant="brand">
          <SparkleIcon size={18} /> Ask AI <SparkleIcon size={18} />
        </Button>
        <Button variant="brand">Next</Button>
        <Button variant="outline">Back</Button>
        <Button>Primary (today's)</Button>
        <Button variant="brand" loading>
          Saving
        </Button>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-3xl font-bold">Calendar pieces</h2>
        <div className="bg-brand-strong flex items-center justify-center gap-6 rounded-lg py-3 text-2xl font-bold">
          <ChevronLeftIcon size={20} /> November <ChevronRightIcon size={20} />
        </div>
        <div className="flex gap-3">
          <span className="border-brand text-brand rounded-2xl px-5 py-3">Gym</span>
          <span className="border-brand text-brand rounded-2xl px-5 py-3">Out n About</span>
        </div>
      </section>

      <section className="flex flex-wrap items-center gap-5 text-charcoal">
        {[SearchIcon, FilterIcon, PlusIcon, UserIcon, ChevronUpIcon, CameraIcon, CheckIcon, SparkleIcon, CloseIcon].map((Icon, i) => (
          <Icon key={i} size={32} />
        ))}
      </section>
    </div>
  )
}

function Placeholder() {
  return <div className="h-3/4 w-1/2 rounded-xl bg-gray-300" />
}
