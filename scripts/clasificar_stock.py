"""Lee el Excel «Stock de Productos» del sistema de la tienda y genera el SQL para Supabase.

Uso:  python scripts/clasificar_stock.py "ruta/Stock MATRIZ - Todas.xlsx" datos/
Crea: datos/stock_01.sql, stock_02.sql… (pegar en el SQL Editor) y datos/stock.json

IMPORTANTE: los archivos generados llevan los COSTOS. La carpeta datos/ está en .gitignore
porque el repositorio es público: no la subas.

Se puede volver a ejecutar cada vez que haya un Excel nuevo: actualiza stock y costo por código
y NO toca precio, visibilidad ni categoría de los productos que ya existen.
"""
import collections, json, os, re, sys, unicodedata
import openpyxl

IVA = 1.15   # el sistema exporta el costo sin IVA; la tienda guarda costo y precio con IVA para que el margen sea real

# Categorías que ya existían + las que hacen falta para el inventario real
CATS = {
    'cemento': None, 'hierro': None, 'herramientas': None, 'materiales-para-obra': None,
    'pinturas': None, 'electricos': None, 'plomeria-sanitarios': None, 'cubiertas': None,
    'tornilleria': ('Tornillería y fijación', 'tornilleria', 9, 'Tornillos, pernos, clavos, tacos y remaches'),
    'cerrajeria': ('Cerrajería y herrajes', 'cerrajeria', 10, 'Cerraduras, candados, bisagras y herrajes'),
    'adhesivos': ('Adhesivos y selladores', 'adhesivos', 11, 'Silicones, pegas, espumas y cintas'),
    'seguridad': ('Seguridad industrial', 'seguridad', 12, 'Botas, guantes, cascos y gafas'),
    'jardin-hogar': ('Jardín y hogar', 'jardin', 13, 'Riego, jardín y artículos para la casa'),
}
H, F, M, P, E, S, T, C, A, B, G, J, U = ('herramientas', 'hierro', 'materiales-para-obra', 'pinturas', 'electricos',
    'plomeria-sanitarios', 'tornilleria', 'cerrajeria', 'adhesivos', 'cemento', 'seguridad', 'jardin-hogar', 'cubiertas')

# (expresión sobre el nombre en mayúsculas, categoría, tipo visible, imagen). Gana la primera que coincide.
R = [
 (r'^(DEVOLUCIONES|SERVICIO|MERCADERIA|COMBUSTIBLE)', None, 'No es producto', ''),
 # pinturas
 (r'^PINTURA .*(CANECA)|^CANECA|CANE$', P, 'Pintura en caneca', 'caneca'),
 (r'^PINTURA.*(1/4|1/20|LITRO|\bLT\b)', P, 'Pintura en tarro', 'tarro-pintura'), (r'^PINTURA', P, 'Pintura', 'galon-pintura'),
 (r'^(SPRAY|LIMPIA CARB)', P, 'Pintura en spray', 'spray'), (r'^(WD|PERMATEX.*TEMPERA)', A, 'Lubricante', 'spray'),
 (r'^(FONDO|SELLADOR|LACA|BARNIZ|DILUYENTE|REMOVEDOR|CATALIZADOR|DESOXIDANTE|RESINPLAST|MADEROL|SECANTE|MAXIKOTE|TINTE).*(1/4|LITRO|\bLT\b|VHP|CONDOR)', P, 'Tinte, laca o sellador', 'tarro-pintura'),
 (r'^(FONDO|SELLADOR|LACA|BARNIZ|DILUYENTE|REMOVEDOR|CATALIZADOR|DESOXIDANTE|RESINPLAST|MADEROL|SECANTE|MAXIKOTE|TINTE)', P, 'Tinte, laca o sellador', 'galon-pintura'),
 (r'^BROCHA|^PINCEL', P, 'Brocha', 'brocha'), (r'^RODILLO|^BANDEJA', P, 'Rodillo', 'rodillo'), (r'^LIJA(?!DORA)', P, 'Lija', 'lija'),
 (r'^PI(G|GE)MENTO', P, 'Pigmento', 'pigmento'), (r'^MASILLA|^PULIMENTO|^ABRILLANTADOR', P, 'Masilla', 'tarro-pintura'),
 # cemento y químicos de obra
 (r'^CEMENTO (GUAPAN|HOLCIM)', B, 'Cemento', 'saco-cemento'), (r'^CEMENTO', A, 'Cemento de contacto', 'tarro-pintura'),
 (r'^(BONDEX|MAXILEVEL|YESO|EMPASTE|ROMERAL|CAL |BLANQUEADOR|SIKAREP)', B, 'Mortero y empaste', 'saco-cemento'),
 (r'^PORCELAN', B, 'Porcelana para juntas', 'funda-porcelana'), (r'^CHOVA', U, 'Lámina asfáltica', 'rollo-chova'),
 (r'^SIKA ?(FLEX|CRYL)|^SILICON|^ADITEC ADIMASTIC', A, 'Silicón y sellador', 'cartucho-silicon'), (r'^SIKA BOOM|^ESPUMA', A, 'Espuma expansiva', 'spray'),
 (r'^SIKA ANCHOR', A, 'Anclaje químico', 'cartucho-silicon'),
 (r'^(SIKA|SIKAFILL|PLASTOCRETE|ADITEC|CURINSOL|SEPAROL)', B, 'Aditivo e impermeabilizante', 'galon-quimico'),
 # adhesivos
 (r'^CINTA (METRICA|TMK)', H, 'Cinta métrica', 'flexometro'), (r'^CINTA PELIGRO', G, 'Cinta de peligro', 'cinta-peligro'),
 (r'^CINTA AISLANTE', E, 'Cinta aislante', 'cinta'), (r'^(CINTA|TEFLON)', A, 'Cinta adhesiva', 'cinta'),
 (r'^(COLA|KALIPEGA|PEGATUBO|SELLAROSCAS|PEGA |LAVADOR)', A, 'Pegamento', 'frasco-pega'),
 (r'^(BRUJITA|PEGAMENTO|PEGATAMENTO|PERMATEX|INDIAN|PASTA)', A, 'Pegamento', 'tubo-pega'),
 # tornillería
 (r'^TORNILLO.*GYPSUM', T, 'Tornillo gypsum', 'tornillo-negro'), (r'^TORNILLO (A )?(P/BROCA|AUTORR|.*P/PLAN)', T, 'Tornillo autoperforante', 'tornillo-hex'),
 (r'^TORNILLO', T, 'Tornillo', 'tornillo'), (r'^TIRAFONDO', T, 'Tirafondo', 'tornillo-hex'),
 (r'^PERNO EXPAN', T, 'Perno de expansión', 'perno-expansion'), (r'^PERNO C/COCO', T, 'Perno cabeza coco', 'perno-coco'), (r'^PERNO', T, 'Perno', 'perno'),
 (r'^(CLAVO|TACHUELA|ESTOPEROL)', T, 'Clavo', 'clavo'), (r'^REMACHE', T, 'Remache', 'remache'), (r'^ARANDELA', T, 'Arandela', 'arandela'),
 (r'^TACO BTI', E, 'Interruptor y toma', 'interruptor'), (r'^TACO', T, 'Taco plástico', 'taco'),
 (r'^(CANCAMO|ARGOLLA|DESTORCEDOR)', T, 'Cáncamo', 'cancamo'), (r'^GANCHO', T, 'Gancho', 'gancho'), (r'^GRILLETE', T, 'Grillete', 'grillete'),
 (r'^GRAPA (C/CLAVO|ELEC)', E, 'Grapa eléctrica', 'grapa'), (r'^GRAPA', T, 'Grapa', 'grapa'), (r'^ABRAZADERA .*HUECO', E, 'Abrazadera EMT', 'grapa'),
 (r'^ABRAZADERA', T, 'Abrazadera', 'abrazadera'), (r'^AMARRA', E, 'Amarra plástica', 'amarra'),
 # hierro
 (r'^VARILLA (LISA|CUADR)', F, 'Varilla lisa', 'varilla-lisa'), (r'^VARILLA', F, 'Varilla corrugada', 'varilla'), (r'^ESTRIBO', F, 'Estribo', 'estribo'), (r'^VIGA', F, 'Viga armada', 'viga'),
 (r'^TUBO (CUAD|RECT)|^ALUMINIO', F, 'Tubo cuadrado', 'tubo-cuadrado'), (r'^TUBO (REDON|POSTE|DE POSTE|TREBOL)', F, 'Tubo redondo', 'tubo-metal'),
 (r'^TUBO CORTINA|^SOPORTE (MURO|PLAFON)|^TERMINAL', J, 'Cortinero', 'tubo-cortina'), (r'^TUBO (FLUO|LED)', E, 'Tubo fluorescente o LED', 'tubo-led'),
 (r'^ANGULO SOP', C, 'Soporte en ángulo', 'soporte-angulo'), (r'^PIE DE AM', C, 'Pie de amigo', 'soporte-angulo'), (r'^ANGULO', F, 'Ángulo', 'angulo'), (r'^TEE LAM', F, 'Tee de hierro', 'angulo'),
 (r'^(PLETINA|PLACA METAL)', F, 'Pletina', 'pletina'), (r'^(CORREA|CANAL \d)', F, 'Correa G', 'correa-g'),
 (r'^(CANAL\b|BAJANTE|SOPORTE P/CANAL|TAPA P/CANAL)', U, 'Canal de agua lluvia', 'canal'),
 (r'^MALLA (ELEC)', F, 'Malla electrosoldada', 'malla'), (r'^MALLA (CERR|HEX|GALV|NEGRA|P/REV|P/CER)', F, 'Malla de alambre', 'malla-rollo'), (r'^MALLA', J, 'Malla plástica', 'malla-rollo'),
 (r'^ALAMBRE PUA', F, 'Alambre de púa', 'alambre-pua'), (r'^ALAMBRE', F, 'Alambre', 'alambre'), (r'^CADENA', F, 'Cadena', 'cadena'),
 (r'^PLANCHA (NEGRA|GALV|TROCK|KUBILOSA)', F, 'Plancha metálica', 'plancha-lisa'),
 # cubiertas
 (r'^PLANCHA (PVC|KUBITEJA)', U, 'Teja', 'teja'), (r'^(PLANCHA|DURATECHO|POLICARBONATO ZINC)', U, 'Plancha para techo', 'plancha-zinc'),
 (r'^POLICARBONATO', U, 'Policarbonato', 'policarbonato'), (r'^CUMBRERO', U, 'Cumbrero', 'cumbrero'),
 # plomería
 (r'^(CODO|HG CODO|TERMOFU(SION)? CODO)', S, 'Codo', 'codo'), (r'^(TEE|FLEX TEE|TERMOFU(SION)? TEE)', S, 'Tee', 'tee'), (r'^YEE', S, 'Yee', 'yee'),
 (r'^TERMOFUSORA|^EMTOP TERMOF', H, 'Termofusora', 'taladro'), (r'^(TAPON|TERMOFUSION TAPON|TERMINAL O)', S, 'Tapón', 'tapon'),
 (r'^(REDUCTOR|FLEX RED)', S, 'Reductor', 'reductor'), (r'^UNION COAX|^CONECTOR COAX|^(SPLIT|SPLINT|CHANCHITO|PESCADITO)', E, 'Accesorio de TV', 'conector-tv'),
 (r'^CONECTOR DE COB', E, 'Conector a tierra', 'grillete'), (r'^CONECTOR RAP', J, 'Conector de manguera', 'pistola-riego'),
 (r'^(UNION|UNIVERSAL|FLEX(?!OM)|TERMOFUSION|ADAPTADOR (DE T|GRIFO|P/LAV|P/ASP)|COLLARIN|NEPLO|HG|ACOPLE|JGO\. ACOPLE|PITON|CAPUCHON)', S, 'Unión y adaptador', 'union'),
 (r'^SIFON DES', S, 'Sifón', 'codo'), (r'^SIFON', S, 'Sifón', 'sifon'),
 (r'^TUBO CONDUIT', E, 'Tubo conduit', 'tubo-pvc'), (r'^TUBO', S, 'Tubo PVC', 'tubo-pvc'),
 (r'^MANGUERA (JARD|TRANS|NEGRA|P/GAS|ANILL)', S, 'Manguera', 'manguera'), (r'^MANGUERA', S, 'Manguera de abasto', 'manguera-abasto'),
 (r'^LLAVE (P/FREG|DE COC)|^MEZCLADORA P/FREG', S, 'Grifería de cocina', 'grifo-cocina'), (r'^(LLAVE P/LAV|MEZCLADORA P/LAV)', S, 'Grifería de lavamanos', 'grifo-lavamanos'),
 (r'^MEZCLADORA.*PINT', H, 'Herramienta manual', 'caja-herramientas'), (r'^LLAVE (P/|PARA |DE )TUBO', H, 'Llave de tubo', 'llave-francesa'),
 (r'^(LLAVE P/DUCHA|MEZCLADORA|DUCHA|BRAZO)', S, 'Ducha', 'ducha'), (r'^LLAVE (DE PASO|DE CORT|DE VER|ANG|P/URI|P/)', S, 'Llave de paso', 'llave-paso'),
 (r'^VALVULA (GAS|IND)', J, 'Válvula de gas', 'valvula-gas'), (r'^(VALVULA (ADM|FLO)|HERRAJE|FLOTADOR|MANIJA P/INO|BALANCIN|SAPITO|REPUESTO P/MEZ)', S, 'Herraje de inodoro', 'herraje'),
 (r'^(VALVUL|GRIFO|MARIPOSA)', S, 'Grifo y válvula', 'llave-paso'), (r'^INODORO', S, 'Inodoro', 'inodoro'), (r'^URINARIO', S, 'Urinario', 'urinario'),
 (r'^LAVABO', S, 'Lavamanos', 'lavabo'), (r'^MUEBLES', S, 'Mueble de baño', 'mueble-bano'), (r'^TAPA P/INO', S, 'Tapa de inodoro', 'tapa-inodoro'),
 (r'^FREGADERO', S, 'Fregadero', 'fregadero'), (r'^REJI', S, 'Rejilla de piso', 'rejilla'), (r'^ESPEJO', S, 'Espejo', 'espejo'),
 (r'^TANQUE MET', J, 'Tanque metálico', 'tanque-metal'), (r'^TANQUE', S, 'Tanque de agua', 'tanque-agua'), (r'^CALEFON', S, 'Calefón', 'calefon'),
 (r'^(EMPAQUE|ANILLO|CUBRE|AIREADOR|ADAP/|CHUPON|UÑETA|RIEL)', S, 'Empaque y repuesto', 'empaque'),
 (r'^(JGO\. ACC|PORTA ?(ROLLO|JAB|CEP)|PORTACEP|PORTAJ|PORTA$|PAPELERA|DISPENSADOR)', S, 'Accesorio de baño', 'accesorio-bano'),
 # eléctricos
 (r'^PLACA.*(INT.*TOM|MIXT)|^(TOMAC.*CAJET|INTERRUP \+)', E, 'Interruptor y toma', 'placa-mixta'), (r'^(PLACA (TOM|TV)|TOMA|SUPRESOR|PROTECTOR DE V|PLACA USB)', E, 'Tomacorriente', 'tomacorriente'),
 (r'^(PLACA|INTERRUP|TIMBRE|PULSADOR|REGULADOR|SWITCH|TAPA P/INT|OJO DE CAN)', E, 'Interruptor y toma', 'interruptor'),
 (r'^(TAPA)', E, 'Tapa eléctrica', 'tapa-ciega'), (r'^BREAKER', E, 'Breaker', 'breaker'), (r'^(CAJA P/BR|BASE P/BR)', E, 'Caja de breakers', 'caja-breaker'),
 (r'^(CAJA DE P|CAJETIN)', E, 'Cajetín', 'cajetin'), (r'^CAJA', H, 'Caja de herramientas', 'caja-herramientas'), (r'^CABLE', E, 'Cable eléctrico', 'cable'),
 (r'^(CANALETA)', E, 'Canaleta', 'canaleta'), (r'^FOCO.*(VINT|NORMAL|60W|DURA|CALEN|ALOG)', E, 'Foco', 'foco-claro'), (r'^FOCO AHO', E, 'Foco ahorrador', 'foco-espiral'), (r'^FOCO', E, 'Foco LED', 'foco'),
 (r'^(LAMP\.?COL|LAMPARA COL)', E, 'Lámpara colgante', 'lampara-colgante'), (r'^LAMPARA TIPO', E, 'Lámpara LED', 'foco'), (r'^(LAMPARA|LAMPA |OJO DE B|ROSETON)', E, 'Panel LED', 'panel-led'),
 (r'^REFLECTOR', E, 'Reflector', 'reflector'), (r'^LINTERNA', E, 'Linterna', 'linterna'), (r'^(ENCHUFE|ADAPT|TOMAC\.)', E, 'Enchufe', 'enchufe'),
 (r'^(BOQUILLA|BENJAMIN)', E, 'Boquilla', 'boquilla'), (r'^EXTENSION P/', H, 'Dado', 'dado'), (r'^EXTENSION', E, 'Extensión eléctrica', 'extension'),
 (r'^(PILA|BATERIA|CARGADOR)', E, 'Pila', 'pila'), (r'^(EXTRACTOR|DUCTO)', E, 'Extractor', None),
 # cerrajería
 (r'^CERRADURA.*(POMO|PHILL|BAÑO)', C, 'Cerradura de pomo', 'cerradura-pomo'), (r'^(CERRADURA.*MANIJA|CERRADURA DIG|MANIJA|AGARRADERA)', C, 'Manija', 'manija'), (r'^CERRADURA', C, 'Cerradura', 'cerradura-caja'),
 (r'^CANDADO', C, 'Candado', 'candado'), (r'^BISAGRA', C, 'Bisagra', 'bisagra'), (r'^PICAPORTE', C, 'Picaporte', 'picaporte'), (r'^(ALADERA|BOTON)', C, 'Tiradera', 'aladera'),
 (r'^(GARRUCHA|JGO\. GARR|RUEDA|POLEA)', C, 'Garrucha y rueda', 'garrucha'), (r'^(TOPE|COLGADOR|JGO\. ANGU|SOPORTE)', C, 'Herraje', 'soporte-angulo'),
 # herramientas
 (r'^(LLAVE FRAN)', H, 'Llave francesa', 'llave-francesa'), (r'^(LLAVE|JGO\. LLAVE M)', H, 'Llave mixta', 'llave-mixta'), (r'^(JGO\. (LLAVE|EXAG)|EMTOP LLAVE)', H, 'Llaves hexagonales', 'llave-hex'),
 (r'^BROCA|^JGO DE BR|^JGO\. (FRES|DE PI)|^MOLDEADOR|^ARBOL', H, 'Broca', 'broca'), (r'^(DADO|JGO\. DADO|JGO\.DADO|BLISTER|EMTOP JGO|ADAPTADOR|RATCHET|MANGO)', H, 'Dado', 'dado'),
 (r'^DISCO.*(MADERA)', H, 'Disco de sierra', 'disco-sierra'), (r'^DISCO.*DIAM|^DISCO P/CON|^DISCO COPA', H, 'Disco diamantado', 'disco-diamante'), (r'^(DISCO|PLATO|PIEDRA)', H, 'Disco abrasivo', 'disco-corte'),
 (r'^SIERRA COPA|^JGO\. SIERRA', H, 'Sierra copa', 'sierra-copa'), (r'^(SIERRA TRON|TROZ)', H, 'Tronzadora', 'amoladora'), (r'^(SIERRA|SEGUETA|SERRUCHO|ARCO)', H, 'Serrucho', 'serrucho'),
 (r'^(EMTOP TAL|EMTOP MEZ|EMTOP CLA|EMTOP VIB|TALADRO|ATORN|PISTOLA (EMTOP|DE CAL|ELEC))', H, 'Taladro', 'taladro'), (r'^(EMTOP AMO|AMOLADORA|LIJADORA|CALADORA)', H, 'Amoladora', 'amoladora'),
 (r'^EMTOP HID|^BOMBA|^SOLDADORA', H, 'Máquina', 'maquina'), (r'^(EMTOP J.*CEP|EMTOP KIT|CEPILLO|JGO\. CEP)', H, 'Cepillo de alambre', 'cepillo'),
 (r'^(EMTOP DES|DESTOR|DESTORNILLADOR|JGO\. DEST|PUNTA|COMPROB)', H, 'Destornillador', 'destornillador'), (r'^MARTILLO|^COMBO', H, 'Martillo', 'martillo'),
 (r'^(ALICATE|PINZA|PELA|REMACHADORA|CORTADORA D|CIZALLA|CAUTIN|PORTAE|PORTAL|TARR|JGO\. TARR)', H, 'Alicate', 'alicate'), (r'^TIJERA', H, 'Tijera', 'tijera'),
 (r'^(CORTADORA)', H, 'Cortadora', 'maquina'), (r'^NIVEL(?!ADOR)', H, 'Nivel', 'nivel'), (r'^FLEXOMETRO|^TIRALIN', H, 'Flexómetro', 'flexometro'), (r'^(ESPATULA|BAILEJO)', H, 'Bailejo y espátula', 'bailejo'),
 (r'^(LLANA|PALETA)', H, 'Llana', 'llana'), (r'^PISTOLA (P/SIL|APL)', H, 'Pistola de silicón', 'pistola-silicon'), (r'^(PISTOLA|ASPERSOR)', J, 'Pistola de riego', 'pistola-riego'),
 (r'^(CINCEL|FORMON|LIMA|BARRETA|PLOMADA)', H, 'Cincel y lima', 'cincel'), (r'^ESCUADRA', H, 'Escuadra', 'escuadra'), (r'^(PRENSA)', H, 'Prensa', 'prensa'), (r'^ESCALERA', H, 'Escalera', 'escalera'),
 (r'^(LAMPA|PALA|EXCAVADORA)', H, 'Pala', 'pala'), (r'^(PICO|AZADON|HACHA|RASTRILLO)', H, 'Pico y azadón', 'pico'), (r'^MACHETE', H, 'Machete', 'machete'), (r'^CARETILLA', H, 'Carretilla', 'carretilla'),
 (r'^(ESTILE)', H, 'Estilete', 'estilete'), (r'^(SUELDA)', H, 'Soldadura', 'electrodo'), (r'^(NIVELADOR|SEPARADOR|CUÑETA)', M, 'Nivelador de cerámica', 'nivelador'),
 (r'^REPUESTO.*FELPA', P, 'Rodillo', 'rodillo'), (r'^(CALIBRADOR|ENGRAS|ACEITERA|EMBUDO|VENTOSA|REPUESTO|LAPIZ|TIZA|PALANCA|PERFOR)', H, 'Herramienta manual', 'caja-herramientas'),
 # materiales, seguridad, hogar
 (r'^CERAMICA', M, 'Cerámica', 'ceramica'), (r'^LADRILLO', M, 'Ladrillo', 'ladrillo'), (r'^MADERA', M, 'Madera', 'madera'), (r'^(PLASTICO|TELA|SACO|VINIL)', M, 'Plástico en rollo', 'rollo-plastico'),
 (r'^(CABO|PIOLA|FAJA|HILO)', M, 'Cabo y piola', 'cabo'), (r'^BOTA', G, 'Botas de caucho', 'bota'), (r'^(GUANTE|BICOLOR|MANGAS|DELANTAL)', G, 'Guantes', 'guante'), (r'^(CASCO|MASCARA)', G, 'Casco', 'casco'),
 (r'^(GAFAS|VIDRIO)', G, 'Gafas', 'gafas'), (r'^(MASCARILLA|FILTRO|PROTECTOR)', G, 'Protección personal', 'mascarilla'), (r'^(CHALECO|IMPERM)', G, 'Chaleco', 'chaleco'), (r'^CONO', G, 'Cono de seguridad', 'cono'),
 (r'^(BALANZA|ROMANA)', J, 'Balanza', 'balanza'), (r'^CAFETERA', J, 'Cafetera', 'cafetera'), (r'^ENVASE', J, 'Envase plástico', 'galon-quimico'), (r'^ESCOBA', J, 'Escoba', 'escoba'),
 (r'^(ACEITE|LIQUIDO)', J, 'Aceite', 'frasco-pega'), (r'^(LANA|GUAYPE|ESPONJA)', J, 'Limpieza', 'guaype'), (r'^LLAMA', P, 'Tinte, laca o sellador', 'tarro-pintura'), (r'^SELLO', B, 'Aditivo e impermeabilizante', 'galon-quimico'),
]
R = [(re.compile(a), b, c, d) for a, b, c, d in R]

# Foto propia para productos que comparten tipo con otros pero no se parecen (gana sobre la foto del tipo)
FOTO = [(r'^ACEITERA', 'aceitera'), (r'^CALIBRADOR', 'calibrador'), (r'^(CASCO.*SOLD|MASCARA\b|VIDRIO)', 'casco-soldar'), (r'^IMPERM', 'impermeable'),
  (r'^CAUTIN', 'cautin'), (r'^CIZALLA', 'cizalla'), (r'^(PORTAE|PORTAL|PINZA.*TIERRA|PINZA TOMAT)', 'soldadura'), (r'^LIMA\b', 'lima'), (r'^COMBO', 'combo'),
  (r'^MARTILLO MAZO', 'mazo'), (r'^HACHA', 'hacha'), (r'^LIJADORA', 'lijadora'), (r'^CALADORA', 'caladora'), (r'^(TIMBRE|PULSADOR)', 'timbre'), (r'^POLEA', 'polea'),
  (r'^SOLDADORA', 'soldadora'), (r'^PROTECTOR.*(OIDO|OREJA)', 'orejeras'), (r'^ACEITE (CASTROL|AMALIE|HAVOL)', 'aceite-motor'), (r'^ESPONJA', 'esponja'),
  (r'^TIJERA.*POD', 'tijera-podar'), (r'^DUCTO', 'ducto'), (r'^RADIOS', 'radio')]
FOTO = [(re.compile(a), b) for a, b in FOTO]

COLORES = [('negro', r'NEGR[OA]?\b|\bNGR\b'), ('rojo-oxido', r'ROJO ?OX'), ('blanco', r'BLANC[OA]|\bBLAN\b|\bBL\b|BONE'), ('rojo', r'ROJ[OA]?\b|FIESTA|VINO|CHERRY|LADRILLO'), ('amarillo', r'AMAR(?!RA)|\bAMA\b|CATERP'),
  ('azul', r'AZUL|MEDITERR'), ('celeste', r'CELESTE|TURQ|MARINA'), ('verde', r'VERDE|MENTA|LIMON'), ('naranja', r'NARAN|TOMAT|MANDARI|MELON'), ('dorado', r'DORAD|\bORO\b|BRONCE|LATON'),
  ('cafe', r'CAF[EÉ]\b|CAOBA|CEDRO|NOGAL|ROBLE|CARAMELO|MIEL|CHANUL|CAPUCH|CHOCO|TABACO|MADERA NAT'), ('crema', r'CREMA|MARFIL|BEIGE|HUESO|ALMENDRA|ARENA|DURAZNO|MARACUYA'), ('rosado', r'ROSAD|FUCSIA|CORAL'),
  ('gris', r'GRIS|PLOM|ALUMIN|PLAT')]
COLORES = [(c, re.compile(r)) for c, r in COLORES]

MARCAS = '''Tolsen Emtop Stanley Truper Bellota DeWalt Irwin Norton Jem Rhino Krino Addison Comando Plastigama Rival Tigre Plastidor FV Edesa Yetka Krauss Cardinal Raptor Lorenzetti
Bticino Veto Cooper Siemens Evlite Osram Silvania Vikingo Brilux Lumiere Condor Adheplast Intaco Aditec Sika Groutex Abro Tekbond Permatex Energizer Eveready Adelca Kubiec Acesco Fandelli Viro Orso Yale Travex Fanal
Forte Globe Fortex Herragro Gavilan Pretul Toolcraft Toolmak Cummings Dexon Induma Incable Conelsa Unidas Latina Mustang Titanium Wesco Decorlac Tramontina Camry Castrol Akros Ixiar Rubi Goliat Milboots'''.split()
ALIAS = {'STY': 'Stanley', 'STANLY': 'Stanley', 'STALEY': 'Stanley', 'KRAUS': 'Krauss', 'CONDEX': 'Condex', 'CKASA': 'Ckasa', 'KUBITECHO': 'Kubiec', 'KUBITEJA': 'Kubiec', 'SQUARE': 'Square D', 'SQUARED': 'Square D',
         '3M': '3M', 'GE': 'General Electric', 'AGA': 'AGA', 'INDURA': 'Indura', 'WD': 'WD-40', 'COMAN': 'Comando', 'TOLS': 'Tolsen', 'FERR': None}

# Abreviaturas seguras del sistema → palabra completa (solo para el nombre que ve el cliente)
ABR = [(r'\bP/\s*', 'para '), (r'\bT/P\b', 'tripa de pato '), (r'\bS/C(ABEZA)?\b', 'sin cabeza '), (r'\bC/U\b', 'cada uno '), (r'\bC/\s*(?=[A-Z])', 'con '), (r'\bS/\s*(?=[A-Z])', 'sin '), (r'\bD/\s*(?=[A-Z])', 'de '),
  (r'\bB/CORONA\b', 'boca corona'), (r'\bJGO\b\.?', 'juego '), (r'\bGALV\b\.?', 'galvanizado '), (r'\bINTERR\b\.?', 'interruptor '), (r'\bTOMAC\b\.?', 'tomacorriente '), (r'\bCONMU(TA)?\b\.?', 'conmutador '),
  (r'\bDES\.\s*', 'desagüe '), (r'\bDESAGUE\b', 'desagüe'), (r'\bRED\.\s*', 'reducción '), (r'\bREDUC\b', 'reducción'), (r'\bROSC\.\s*', 'roscable '), (r'\bLAM\b', 'laminado'), (r'\bRECT\b\.?', 'rectangular '), (r'\bMANG\b', 'manguera'),
  (r'\bFREG\b\.?', 'fregadero '), (r'\bLAVAM\b\.?', 'lavamanos '), (r'\bLAVAMANO\b', 'lavamanos'), (r'\bDURAC\b\.?', 'Duracryl '), (r'\bEXT\.\s*', 'exterior '), (r'\bINTER\.\s*', 'interior '), (r'\bGL\b', 'galón'), (r'\bGALON\b', 'galón'),
  (r'\bANTICOR\b', 'anticorrosiva'), (r'(\d/\d+)\s*G\b', r'\1 galón'), (r'\bPZCS\b|\bPZS\b|\bPCS\b|\bPSC\b|\bPCZ\b', 'piezas'), (r'\bUNID?\b|\bUND\b', 'unidades'), (r'\bREFORZ(AD)?\b', 'reforzado'), (r'\bELECTR?\b\.?', 'eléctrico '),
  (r'\bSTY\b|\bSTANLY\b|\bSTALEY\b', 'Stanley'), (r'\bINALAM?B?\b', 'inalámbrico'), (r'\bSOBREP\b\.?', 'sobrepuesto '), (r'\bBRILLA?N?\b', 'brillante'), (r'\bCR\b', 'cromado'), (r'\bEST\b', 'estribo'), (r'\bPEQ\b\.?', 'pequeño '),
  (r'\bDESTORNILLA\b|\bDESTOR\b', 'destornillador'), (r'\bESTREL?\b', 'estrella'), (r"''|´´|``", '"'), (r'\bBLAN\b', 'blanco'), (r'\bNEGR\b', 'negro'), (r'\bNGR\b', 'negra'), (r'\bAMARI?L?\b', 'amarillo'), (r'\bCARETILLA\b', 'carretilla')]
ABR = [(re.compile(a), b) for a, b in ABR]
TILDES = dict(anillo='anillo', angulo='ángulo', valvula='válvula', lampara='lámpara', extension='extensión', union='unión', tapon='tapón', electrica='eléctrica', electrico='eléctrico', metalica='metálica', metalico='metálico',
  plastico='plástico', plastica='plástica', ceramica='cerámica', cafe='café', sifon='sifón', silicon='silicón', pigmento='pigmento', presion='presión', reduccion='reducción', expansion='expansión', reten='retén', flexometro='flexómetro',
  espatula='espátula', cancamo='cáncamo', metrica='métrica', fluorescente='fluorescente', acordeon='acordeón', jabon='jabón', jardin='jardín', proteccion='protección', solido='sólido', automatico='automático', asfaltico='asfáltico', calefon='calefón', azadon='azadón', formon='formón')
SIGLAS = {'PVC', 'LED', 'EMT', 'USB', 'TV', 'HP', 'PSI', 'FV', 'AGA', 'GO', 'GE', 'AA', 'AAA', 'DIN', 'BP', 'VHP', 'LVA', 'KW', 'II', '3M', 'WD', 'YEE'}


def nombre_bonito(n):
    s = ' ' + re.sub(r'\s+', ' ', n.upper().replace('*', ' x ').replace('´´', '"')) + ' '
    for a, b in ABR: s = a.sub(b, s)
    marcas = {m.upper(): m for m in MARCAS}
    out = []
    for w in s.split():
        base = re.sub(r'[^A-ZÑÁÉÍÓÚa-zñáéíóúü0-9]', '', w)
        if base.upper() in marcas: w = w.replace(base, marcas[base.upper()])
        elif base in SIGLAS or re.search(r'\d', w): w = re.sub(r'(?<=\d)(MM|CM|KG|ML|M|G|LBS?|MTS?|LT)\b', lambda m: {'MTS': 'm', 'MT': 'm', 'LBS': ' lb', 'LB': ' lb', 'G': ' g' if 0 else 'g', 'LT': ' L'}.get(m[1], m[1].lower() if m[1] != 'KG' else ' kg'), w)
        elif w.isupper() or base.isupper():
            w = w.lower(); w = TILDES.get(w, w)
        out.append(w)
    s = ' '.join(out); s = re.sub(r'\s+([.,])', r'\1', s); s = re.sub(r'\bx x\b', 'x', s).strip(' .,-')
    return s[:1].upper() + s[1:]


UNID = [(r'^(CABLE|CADENA|MANGUERA NEGRA|MANGUERA ANI|PLASTICO NEGRO DOBLE|LIJA METROS)(?!.*ROLLO)|\bMETROS?$|\*METRO', 'metro'), (r'\b(LB|LIBRAS)\b(?!.*(KG|FUNDA))', 'libra'), (r'\bROLLO', 'rollo'), (r'\bPAR\b', 'par'),
        (r'\bGALON\b|\bGL\b', 'galón'), (r'\bLITRO\b|\bLT\b', 'litro'), (r'\bCAJA\b.*(UND|\d{3,4})|CAJA$', 'caja'), (r'\bFUNDA\b', 'funda'), (r'^(CEMENTO GUAPAN|BONDEX|MAXILEVEL|YESO SACO)', 'saco'), (r'^JGO|\bJUEGO\b|\bJGO\b', 'juego')]


def sql(v):
    if v is None: return 'null'
    if isinstance(v, (int, float)): return repr(v)
    return "'" + str(v).replace("'", "''") + "'"


def main(xlsx, dest):
    ws = openpyxl.load_workbook(xlsx, data_only=True).active
    filas, sin, vistos = [], [], set()
    for r in ws.iter_rows(min_row=14, values_only=True):
        if not r[0] or not r[1]: continue
        sku, orig = str(r[0]).strip(), re.sub(r'\s+', ' ', str(r[1])).strip()
        N = unicodedata.normalize('NFC', orig.upper()).strip(' .')
        cat = tipo = img = None
        for rx, c, t, i in R:
            if rx.search(N): cat, tipo, img = c, t, i; break
        else: sin.append(orig)
        img = next((f for rx, f in FOTO if rx.search(N)), img)
        if tipo == 'No es producto': print('omitido:', orig); continue
        color = next((c for c, rx in COLORES if rx.search(N)), None)
        marca = next((ALIAS.get(w) or next((m for m in MARCAS if m.upper() == w), None) for w in re.findall(r'[A-Z0-9]+', N)
                      if ALIAS.get(w) or any(m.upper() == w for m in MARCAS)), None)
        unidad = next((u for rx, u in UNID if re.search(rx, N)), 'unidad')
        # Un costo mayor a $10 no es de un metro: es el rollo completo (o la pieza, si dice "por 6 metros")
        if unidad == 'metro' and float(r[17] or 0) * IVA > 10: unidad = 'unidad' if re.search(r'POR \d+ METROS', N) else 'rollo'
        nom = nombre_bonito(orig); slug = re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFD', nom.lower()).encode('ascii', 'ignore').decode()).strip('-')[:80]
        base, k = slug, 2
        while slug in vistos: slug = f'{base}-{k}'; k += 1
        vistos.add(slug)
        filas.append(dict(sku=sku, system_name=orig, name=nom, slug=slug, cat=cat, tipo=tipo, img=img, color=color, brand=marca, unit=unidad,
                          cost=round(float(r[17] or 0) * IVA, 4), stock=max(0, round(float(str(r[10]).replace(',', '.')), 2)), neg=float(str(r[10]).replace(',', '.')) < 0))
    os.makedirs(dest, exist_ok=True)
    # Imágenes disponibles: public/images/productos/<imagen>[-<color>].webp
    carpeta = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'images', 'productos')
    hay = {f[:-5] for f in os.listdir(carpeta)} if os.path.isdir(carpeta) else set()
    for f in filas:
        k = f"{f['img']}-{f['color']}" if f['color'] else f['img']
        f['archivo'] = k if k in hay else f['img'] if f['img'] in hay else None
    json.dump(filas, open(os.path.join(dest, 'stock.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    cab = "insert into public.categories (name, slug, icon, sort_order, description, is_active) values\n" + ',\n'.join(
        f"({sql(v[0])},{sql(k)},{sql(v[1])},{v[2]},{sql(v[3])},false)" for k, v in CATS.items() if v) + "\non conflict (slug) do nothing;\n"
    n = 1000
    for i in range(0, len(filas), n):
        vals = ',\n'.join('(' + ','.join(sql(f[c]) for c in ('sku', 'system_name', 'name', 'slug', 'cat', 'tipo', 'brand', 'unit', 'cost', 'stock', 'archivo')) + ')' for f in filas[i:i + n])
        q = (cab if i == 0 else '') + f"""with d(sku,system_name,name,slug,cat,tipo,brand,unit,cost,stock,img) as (values
{vals}
), p as (
  insert into public.products (sku, system_name, name, slug, category_id, tipo, brand, unit, cost, stock, price, is_active)
  select d.sku, d.system_name, d.name, d.slug, c.id, d.tipo, d.brand, d.unit, d.cost::numeric, d.stock::numeric, 0, false
  from d left join public.categories c on c.slug = d.cat
  on conflict (sku) do update set cost = excluded.cost, stock = excluded.stock, system_name = excluded.system_name, tipo = excluded.tipo
  returning id, sku
), borra as (
  delete from public.product_images i using p where i.product_id = p.id and i.is_reference
)
insert into public.product_images (product_id, url, alt, is_primary, is_reference)
select p.id, '/images/productos/' || d.img || '.webp', d.name, not exists (select 1 from public.product_images x where x.product_id = p.id and not x.is_reference), true
from p join d using (sku) where d.img is not null;
"""
        open(os.path.join(dest, f'stock_{i // n + 1:02d}.sql'), 'w', encoding='utf-8', newline='\n').write(q)
    print(len(filas), 'productos;', len(sin), 'sin clasificar:', sin[:60])
    print('stock negativo en el sistema (cargado como 0):', sum(f['neg'] for f in filas))
    print(collections.Counter(f['cat'] for f in filas).most_common())
    c = collections.Counter(f['img'] for f in filas); print(len(c), 'imágenes base:', c.most_common())
    print('sin imagen:', sum(f['archivo'] is None for f in filas))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8'); main(*sys.argv[1:3])
