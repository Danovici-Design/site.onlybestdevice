import { NextResponse } from "next/server"

import { getOfferPeriods } from "@lib/data/offer-periods"

/**
 * Perioada reducerii pe fiecare variantă, cerută din browser abia când
 * vizitatorul deschide „În limita stocului disponibil".
 *
 * Nu se mai citește la randarea paginii de produs: un fetch cu `revalidate:
 * 300` în pagină coboară revalidarea ISR a întregii pagini la 5 minute, deci
 * fiecare pagină de produs vizitată se rescria de ~12 ori pe oră (ISR Writes
 * ×6 pe factura Vercel, din 23.11.2026). Aici e o rută dinamică ținută 5
 * minute pe CDN: fără ISR. Nimic nu golește cache-ul (schimbarea datelor unei
 * price list nu emite eveniment), deci o mutare din Admin se vede în cel mult
 * ~6 minute — de aceea stale-while-revalidate e scurt, nu o oră.
 */
export const dynamic = "force-dynamic"

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  const { productId } = await params
  if (!/^prod_[A-Za-z0-9]{1,60}$/.test(productId)) {
    return NextResponse.json({ error: "invalid" }, { status: 400 })
  }
  try {
    const periods = await getOfferPeriods(productId)
    return NextResponse.json(
      { periods },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=60",
        },
      }
    )
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 })
  }
}
