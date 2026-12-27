import type { Directive } from 'vue'
import { Tooltip } from 'primevue'

/*
  Textos de ayuda (Javier, 27-dic-2026): el primero espera un momento antes de salir, para que la tabla
  no parpadee cuando el mouse solo pasa de largo. Si ya hay uno abierto (o se acaba de cerrar), el
  ícono vecino lo muestra al instante. Con el teclado (foco) siguen saliendo de inmediato.
*/
const ESPERA_PRIMERO = 400
const VENTANA_VECINO = 500
let ultimoCierre = 0

type ElTooltip = HTMLElement & { $_ptooltipShowDelay?: number; $_ptooltipId?: string }
type Instancia = {
  show: (el: HTMLElement, options: unknown, showDelay?: number) => void
  hide: (el: HTMLElement, hideDelay?: number) => void
}

const abierto = (el: ElTooltip) => !!el.$_ptooltipId && !!document.getElementById(el.$_ptooltipId)

// La directiva de PrimeVue trae extend() aunque sus tipos no lo declaran
const Base = Tooltip as unknown as { extend: (nombre: string, opciones: object) => Directive }

export const TooltipPortal = Base.extend('tooltip', {
  methods: {
    onMouseEnter(this: Instancia, event: MouseEvent, options: unknown) {
      const el = event.currentTarget as ElTooltip
      const propio = el.$_ptooltipShowDelay || 0
      const vecino = Date.now() - ultimoCierre < VENTANA_VECINO
      this.show(el, options, propio || (vecino ? 0 : ESPERA_PRIMERO))
    },
    onMouseLeave(this: Instancia, event: MouseEvent) {
      const el = event.currentTarget as ElTooltip & { $_ptooltipHideDelay?: number }
      if (abierto(el)) ultimoCierre = Date.now()
      this.hide(el, el.$_ptooltipHideDelay || 0)
    },
  },
})
