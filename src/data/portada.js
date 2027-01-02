// Productos que se muestran en la portada, por su dirección (slug). Precio, foto y stock salen siempre del catálogo:
// si un producto se oculta desde el panel, deja de aparecer aquí.
export const VITRINA = [ // cada recuadro va rotando entre sus productos
  ['cemento-guapan-50-kg', 'ladrillo-visto-susudel', 'carretilla-reforzada-roja-mineria'],
  ['varilla-corrugada-12mm-x-12-adelca', 'malla-electrosoldada-4-x15x15', 'plancha-pvc-teja-espano-negra-3-72'],
  ['taladro-dewalt-perc-1-2-x-710w-dwd024', 'amoladora-dewalt-4-1-2-dwe4020', 'flexometro-stanley-5m'],
  ['pintura-exterior-latex-ckasa-blanco-h-galon', 'foco-led-evlite-9w-luz-fria', 'llave-para-lavamanos-krauss-capri-lujo'],
]
export const ESTANTES = [
  { t: 'Obra gris', to: '/catalogo/cemento', slugs: ['cemento-guapan-50-kg', 'varilla-corrugada-12mm-x-12-adelca', 'malla-electrosoldada-4-x15x15', 'ladrillo-visto-susudel', 'pala-bellota-puntona-optima'] },
  { t: 'Electricidad', to: '/catalogo/electricos', slugs: ['foco-led-evlite-9w-luz-fria', 'breaker-ge-para-caja-delgado-20a', 'cable-flexible-elec-cablec-12-x-metro', 'placa-tomacorriente-general-blanco', 'placa-interruptor-simple-general-blanco'] },
  { t: 'Pinta y renueva', to: '/catalogo/pinturas', slugs: ['pintura-exterior-latex-ckasa-blanco-h-galon', 'rodillo-felpa-9-antigoteo-blanco', 'brocha-comando-3', 'inodoro-edesa-bone-completo', 'llave-para-lavamanos-krauss-capri-lujo'] },
  { t: 'Herramientas', to: '/catalogo/herramientas', slugs: ['taladro-dewalt-perc-1-2-x-710w-dwd024', 'amoladora-dewalt-4-1-2-dwe4020', 'flexometro-stanley-5m', 'candado-tolsen-rectangular-60mm', 'carretilla-reforzada-roja-mineria'] },
]
// Marcas con más productos en el catálogo
export const MARCAS = ['Tolsen', 'Stanley', 'DeWalt', 'Bellota', 'Adelca', 'Plastigama', 'Edesa', 'FV', 'Sika', 'Bticino', 'Kubiec', 'Fandelli']
/** Foto de cada categoría; si se crea una nueva desde el panel, se usa su icono */
export const CAT_IMG = {
  cemento: 'saco-cemento', hierro: 'varilla', herramientas: 'taladro', 'materiales-para-obra': 'foto-ladrillo', pinturas: 'galon-pintura-blanco',
  electricos: 'foco', 'plomeria-sanitarios': 'foto-cocina-pared', cubiertas: 'teja', tornilleria: 'tornillo-hex', cerrajeria: 'candado-dorado',
  adhesivos: 'foto-silicon', seguridad: 'foto-casco-amarillo', 'jardin-hogar': 'foto-manguera-verde',
}
