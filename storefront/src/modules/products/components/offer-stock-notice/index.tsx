"use client"

import { CaretDown } from "@phosphor-icons/react/dist/ssr"
import { clx } from "@medusajs/ui"
import { useId, useRef, useState } from "react"

import {
  formatOfferPeriod,
  type OfferPeriods,
} from "@lib/util/offer-period"

type Props = {
  productId: string
  /** Varianta aleasă; fără alegere, prima variantă redusă. */
  variantId?: string | null
}

/**
 * Mențiunea obligatorie la produsele la ofertă: „În limita stocului
 * disponibil". Perioada ofertei stă în spatele unui click, ca sub preț să
 * rămână un singur rând scurt.
 *
 * Perioada se cere din browser abia la primul click (`/api/offer-periods`),
 * nu la randarea paginii: în pagină, revalidarea ei de 5 minute rescria ISR-ul
 * fiecărei pagini de produs de ~12 ori pe oră (vezi ruta).
 */
const OfferStockNotice = ({ productId, variantId }: Props) => {
  const [open, setOpen] = useState(false)
  // undefined = încă necerut; null = eroare.
  const [periods, setPeriods] = useState<OfferPeriods | null | undefined>()
  const id = useId()

  // O singură cerere în zbor; un răspuns întârziat nu-l suprascrie pe cel bun.
  const loading = useRef(false)

  const load = async () => {
    if (loading.current) return
    loading.current = true
    setPeriods(undefined)
    try {
      const res = await fetch(
        `/api/offer-periods/${encodeURIComponent(productId)}`
      )
      if (!res.ok) throw new Error(String(res.status))
      const data = (await res.json()) as { periods?: OfferPeriods }
      setPeriods(data.periods ?? {})
    } catch {
      setPeriods(null)
    } finally {
      loading.current = false
    }
  }

  const toggle = () => {
    const opening = !open
    setOpen(opening)
    // Cere doar la deschidere: prima dată, sau din nou după o eroare.
    if (opening && (periods === undefined || periods === null)) void load()
  }

  // Varianta aleasă are doar perioada ei — niciodată datele altei variante.
  // Fără alegere, prima variantă redusă.
  const period = periods
    ? variantId
      ? periods[variantId]
      : Object.values(periods)[0]
    : undefined

  const text =
    periods === undefined
      ? "Se încarcă perioada ofertei…"
      : period
        ? formatOfferPeriod(period)
        : periods === null
          ? "Perioada ofertei nu poate fi afișată acum."
          : "Ofertă valabilă în limita stocului disponibil."

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={id}
        className="inline-flex items-center gap-1 self-start text-xs font-medium text-brand-dark/50 underline decoration-dashed underline-offset-4 transition-colors hover:text-brand-dark"
      >
        În limita stocului disponibil
        <CaretDown
          size={11}
          weight="bold"
          aria-hidden
          className={clx("transition-transform", open && "rotate-180")}
        />
      </button>
      <p
        id={id}
        hidden={!open}
        aria-live="polite"
        className="text-xs text-brand-dark/70"
      >
        {open ? text : null}
      </p>
    </div>
  )
}

export default OfferStockNotice
