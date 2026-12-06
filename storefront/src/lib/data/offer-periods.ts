import { sdk } from "@lib/config"
import type { OfferPeriods } from "@lib/util/offer-period"

/**
 * Perioada reducerii pe fiecare variantă a produsului (`/store/offer-periods`),
 * pentru data din mențiunea „În limita stocului disponibil".
 *
 * Doar pentru ruta `/api/offer-periods/[productId]` (cache pe CDN). NU o chema
 * dintr-o pagină: orice fetch cu revalidare scurtă coboară ISR-ul paginii
 * întregi (vezi ruta). Aruncă la eroare.
 */
export const getOfferPeriods = async (productId: string): Promise<OfferPeriods> => {
  const { periods } = await sdk.client.fetch<{ periods: OfferPeriods }>(
    `/store/offer-periods`,
    {
      method: "GET",
      query: { product_id: productId },
      cache: "no-store",
    }
  )
  return periods ?? {}
}
