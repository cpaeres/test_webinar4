import { describe, expect, it } from 'vitest'
import { generateItinerary, type TripInput } from '../src/lib/trips'

const baseTrip: TripInput = {
  origin: 'Pereira',
  destination: 'Cartagena',
  travelers: 2,
  budgetCop: 2_000_000,
  days: 3,
  interests: ['cultura', 'gastronomía'],
}

describe('generación de rutas', () => {
  it.each(['Barranquilla', 'Bogotá', 'Medellín', 'Cali', 'Cartagena'] as const)(
    'genera un itinerario utilizable para %s',
    (destination) => {
      const route = generateItinerary({ ...baseTrip, destination })

      expect(route.title).toBeTruthy()
      expect(route.summary).toBeTruthy()
      expect(route.dailyPlans).toHaveLength(baseTrip.days)
      expect(route.estimatedTotalCop).toBeGreaterThanOrEqual(0)
      expect(Number.isFinite(route.estimatedTotalCop)).toBe(true)
      for (const day of route.dailyPlans) {
        expect(day.activities.length).toBeGreaterThan(0)
        for (const activity of day.activities) {
          expect(activity.name).toBeTruthy()
          expect(Number.isFinite(activity.estimatedCostCop)).toBe(true)
          expect(activity.estimatedCostCop).toBeGreaterThanOrEqual(0)
        }
      }
    },
  )

  it('ajusta la duración al número de días solicitado', () => {
    expect(generateItinerary({ ...baseTrip, days: 1 }).dailyPlans).toHaveLength(1)
    expect(generateItinerary({ ...baseTrip, days: 5 }).dailyPlans).toHaveLength(5)
  })

  it.each([
    { travelers: 0 },
    { budgetCop: -1 },
    { days: 0 },
    { days: 15 },
  ])('rechaza datos básicos inválidos: %o', (change) => {
    expect(() => generateItinerary({ ...baseTrip, ...change })).toThrow()
  })

  it('advierte cuando las actividades exceden el presupuesto disponible', () => {
    const route = generateItinerary({ ...baseTrip, budgetCop: 0 })
    expect(route.estimatedTotalCop).toBeGreaterThan(0)
    expect(route.tips.some((tip) => tip.includes('superan tu presupuesto'))).toBe(true)
  })
})
