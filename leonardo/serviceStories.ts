/**
 * What each service page shows instead of explaining: the sheet its visitor fights with today and
 * the same sheet once the service is running (FixSheet.tsx). All figures are samples; where rows
 * have a total, it adds up. Keyed by the slug in servicesData.ts.
 */
type Cells = [string, string, string];
export type StoryRow = {
  bad: Cells;
  /** Without it the row is a duplicate and drops out. */
  good?: Cells;
};
export type ServiceStory = {
  /** Its name on the sheet tabs. */
  tab: string;
  /** The problem in the visitor's words, for the sticky notes on the services page. */
  quote: string;
  file: string;
  head: Cells;
  rows: StoryRow[];
  /** Cell that gets circled while the sheet is a mess: [row, column]. */
  mark: [number, number];
  badNote: string;
  goodNote: string;
  /** The final check: two sources that must agree, and the difference between them. */
  tie: [label: string, value: string][];
};

export const STORIES: Record<string, ServiceStory> = {
  'dashboards-power-bi-guatemala': {
    tab: 'Power BI',
    quote: 'Llego a la reunión y cada quien trae una cifra distinta.',
    file: 'Ventas por sucursal.xlsx',
    head: ['Sucursal', 'Ventas', 'Margen'],
    rows: [
      { bad: ['zona 10', 'Q 184,200.00', '#DIV/0!'], good: ['Zona 10', 'Q184,200', '31.4%'] },
      { bad: ['Z.10 (2)', '184200', '31%'] },
      { bad: ['Mixco', 'Q 96,750', '???'], good: ['Mixco', 'Q96,750', '28.9%'] },
      { bad: ['Xela', '#REF!', '27%'], good: ['Xela', 'Q71,300', '27.2%'] },
      { bad: ['TOTAL', 'no cuadra', '—'], good: ['Total', 'Q352,250', '29.9%'] },
    ],
    mark: [4, 1],
    badNote: '¿cuál zona 10 es la buena?',
    goodNote: 'cuadra con la fuente',
    tie: [['Archivos de origen', 'Q352,250'], ['Dashboard', 'Q352,250'], ['Diferencia', 'Q0']],
  },
  'automatizar-reportes-excel-sheets': {
    tab: 'Excel y Sheets',
    quote: 'Paso horas copiando filas antes de poder analizar algo.',
    file: 'Reporte_semanal_v7 (3).xlsx',
    head: ['Archivo', 'Filas', 'Estado'],
    rows: [
      { bad: ['ventas_s48.xlsx', '1,204', 'copiar a mano'], good: ['ventas_s48.xlsx', '1,204', '✓ cargado'] },
      { bad: ['ventas_s48 (1)', '1,204', '¿repetido?'] },
      { bad: ['inventario.csv', '#VALUE!', 'otras columnas'], good: ['inventario.csv', '862', '✓ cargado'] },
      { bad: ['cobros_nov.xls', '317', 'copiar a mano'], good: ['cobros_nov.xls', '317', '✓ cargado'] },
      { bad: ['Reporte final', '3,270 ??', 'enviar a seis'], good: ['Reporte final', '2,383', '✓ enviado 7:00'] },
    ],
    mark: [4, 1],
    badNote: 'otra vez a mano…',
    goodNote: 'sale solo cada lunes',
    tie: [['Reporte hecho a mano', '2,383 filas'], ['Reporte automático', '2,383 filas'], ['Diferencia', '0']],
  },
  'automatizacion-procesos-pymes': {
    tab: 'Procesos',
    quote: 'Cuando falta la persona que sabe hacerlo, todo se detiene.',
    file: 'Pedidos por procesar.xlsx',
    head: ['Pedido', 'Paso', 'Quién'],
    rows: [
      { bad: ['1042', 'copiar al sistema', 'Marta'], good: ['1042', '✓ registrado', 'automático'] },
      { bad: ['1043', 'copiar al sistema', '¿Marta?'], good: ['1043', '✓ registrado', 'automático'] },
      { bad: ['1043 (2)', 'ya estaba…', '—'] },
      { bad: ['1044', 'falta el NIT', 'nadie'], good: ['1044', 'falta el NIT', 'aviso a Marta'] },
      { bad: ['Correos', 'uno por uno', 'Marta'], good: ['Correos', '✓ enviados 7:05', 'automático'] },
    ],
    mark: [3, 2],
    badNote: '¿y si Marta no viene?',
    goodNote: 'Marta solo revisa lo raro',
    tie: [['Pedidos recibidos', '214'], ['Pedidos con respuesta', '214'], ['Diferencia', '0']],
  },
  'integracion-crm-erp-apis': {
    tab: 'CRM y ERP',
    quote: 'El pedido se captura en el CRM… y otra vez en el ERP.',
    file: 'CRM contra ERP.xlsx',
    head: ['Cliente', 'CRM', 'ERP'],
    rows: [
      { bad: ['Tienda Norte', 'activo', 'inactivo'], good: ['Tienda Norte', 'activo', 'activo'] },
      { bad: ['Tda. Norte', 'duplicado', '—'] },
      { bad: ['Tienda Centro', 'Q 12,400', '#N/A'], good: ['Tienda Centro', 'Q12,400', 'Q12,400'] },
      { bad: ['Tienda Sur', 'pedido 318', 'sin pedido'], good: ['Tienda Sur', 'pedido 318', 'pedido 318'] },
      { bad: ['Última carga', 'ayer??', 'el viernes'], good: ['Última carga', '7:00 am', '7:00 am'] },
    ],
    mark: [0, 2],
    badNote: '¿activo o inactivo?',
    goodNote: 'los dos dicen lo mismo',
    tie: [['Pedidos en el CRM', '318'], ['Pedidos en el ERP', '318'], ['Duplicados', '0']],
  },
  'pronosticos-ventas-demanda': {
    tab: 'Pronósticos',
    quote: 'Compro según el último mes, aunque la temporada es otra.',
    file: 'compras_diciembre.xlsx',
    head: ['Producto', 'Noviembre', 'Diciembre'],
    rows: [
      { bad: ['Canastas', '310', '¿310?'], good: ['Canastas', '310', '840 ± 90'] },
      { bad: ['Café 1 lb', '1,120', 'igual'], good: ['Café 1 lb', '1,120', '1,180 ± 60'] },
      { bad: ['cafe 1lb', '1120', 'repetido'] },
      { bad: ['Vasos', '640', 'al ojo'], good: ['Vasos', '640', '590 ± 45'] },
      { bad: ['Error', '???', '???'], good: ['Error medio', 'medido', '6.4%'] },
    ],
    mark: [0, 2],
    badNote: 'diciembre nunca es igual',
    goodNote: 'con rango, no a ciegas',
    tie: [['Pronóstico de prueba', '1,180'], ['Venta real', '1,142'], ['Error', '3.3%']],
  },
  'small-business-dashboards': {
    tab: 'Dashboards',
    quote: 'Every manager brings a different sales number.',
    file: 'Sales by location.xlsx',
    head: ['Location', 'Sales', 'Margin'],
    rows: [
      { bad: ['downtown', '$ 184,200.00', '#DIV/0!'], good: ['Downtown', '$184,200', '31.4%'] },
      { bad: ['Dwntwn (2)', '184200', '31%'] },
      { bad: ['Eastside', '$ 96,750', '???'], good: ['Eastside', '$96,750', '28.9%'] },
      { bad: ['Online', '#REF!', '27%'], good: ['Online', '$71,300', '27.2%'] },
      { bad: ['TOTAL', 'doesn’t add up', '—'], good: ['Total', '$352,250', '29.9%'] },
    ],
    mark: [4, 1],
    badNote: 'which downtown is right?',
    goodNote: 'matches the source',
    tie: [['Source files', '$352,250'], ['Dashboard', '$352,250'], ['Difference', '$0']],
  },
  'excel-report-automation': {
    tab: 'Excel & Sheets',
    quote: 'I spend hours copying rows before I can analyze anything.',
    file: 'Weekly_report_v7 (3).xlsx',
    head: ['File', 'Rows', 'Status'],
    rows: [
      { bad: ['sales_wk48.xlsx', '1,204', 'copy by hand'], good: ['sales_wk48.xlsx', '1,204', '✓ loaded'] },
      { bad: ['sales_wk48 (1)', '1,204', 'duplicate?'] },
      { bad: ['inventory.csv', '#VALUE!', 'columns moved'], good: ['inventory.csv', '862', '✓ loaded'] },
      { bad: ['invoices_nov.xls', '317', 'copy by hand'], good: ['invoices_nov.xls', '317', '✓ loaded'] },
      { bad: ['Final report', '3,270 ??', 'email to six'], good: ['Final report', '2,383', '✓ sent 7:00'] },
    ],
    mark: [4, 1],
    badNote: 'by hand, again…',
    goodNote: 'goes out by itself on Monday',
    tie: [['Manual report', '2,383 rows'], ['Automated report', '2,383 rows'], ['Difference', '0']],
  },
  'quickbooks-dashboard': {
    tab: 'QuickBooks',
    quote: 'I found out they were 60 days late when cash got tight.',
    file: 'QB export Nov + sales.xlsx',
    head: ['Customer', 'Invoiced', 'Overdue'],
    rows: [
      { bad: ['Customer A', '$18,400', 'no idea'], good: ['Customer A', '$18,400', '62 days'] },
      { bad: ['Cust. A', '18400', 'same one?'] },
      { bad: ['Customer B', '#N/A', '—'], good: ['Customer B', '$9,250', 'paid'] },
      { bad: ['Customer C', '$12,900', '???'], good: ['Customer C', '$12,900', '8 days'] },
      { bad: ['Revenue', '37,200 / 40,550', 'which one?'], good: ['Revenue', '$40,550', 'matches QB'] },
    ],
    mark: [0, 2],
    badNote: 'how late is this one?',
    goodNote: 'you see it before cash gets tight',
    tie: [['QuickBooks', '$40,550'], ['Dashboard', '$40,550'], ['Difference', '$0']],
  },
  'call-center-kpi-dashboards': {
    tab: 'KPI dashboards',
    quote: 'Service level dropped and nobody can say why.',
    file: 'ACD vs CRM Monday.xlsx',
    head: ['Queue', 'Service level', 'Why'],
    rows: [
      { bad: ['Billing', '81%', '?'], good: ['Billing', '81%', 'on target'] },
      { bad: ['billing_new', 'n/a', 'same queue?'] },
      { bad: ['Support', '64%', 'no idea'], good: ['Support', '64%', '9–11 am, 3 short'] },
      { bad: ['Sales', '#REF!', '?'], good: ['Sales', '88%', 'on target'] },
      { bad: ['Calls', '3,967 / 4,102', 'which one?'], good: ['Calls', '4,102', 'ACD = CRM'] },
    ],
    mark: [2, 2],
    badNote: 'why did it drop?',
    goodNote: 'now you know when, and why',
    tie: [['Calls in the ACD', '4,102'], ['Calls in the dashboard', '4,102'], ['Difference', '0']],
  },
  'bpo-client-reporting-automation': {
    tab: 'Client reporting',
    quote: 'The client found the missing file before we did.',
    file: 'Client packs wk48 FINAL.xlsx',
    head: ['Account', 'Pack', 'Status'],
    rows: [
      { bad: ['Account A', 'rebuild by hand', 'in progress'], good: ['Account A', 'built 6:00 am', '✓ sent'] },
      { bad: ['Account A v2', 'old file', 'delete?'] },
      { bad: ['Account B', '#REF!', 'check totals'], good: ['Account B', 'built 6:00 am', '✓ sent'] },
      { bad: ['Account C', 'column moved', 'found on Friday'], good: ['Account C', 'column moved', 'held for review'] },
      { bad: ['Totals', 'by hand', '???'], good: ['Totals', 'checked', 'match source'] },
    ],
    mark: [3, 2],
    badNote: 'the client saw it first',
    goodNote: 'caught before it went out',
    tie: [['Source export', '18,640 rows'], ['Client pack', '18,640 rows'], ['Difference', '0']],
  },
  'contact-center-qa-reporting': {
    tab: 'QA scorecards',
    quote: 'Is it one rubric item, or the whole team?',
    file: 'QA evals all programs.xlsx',
    head: ['Rubric item', 'Average', 'Where'],
    rows: [
      { bad: ['Greeting', '4.6', '?'], good: ['Greeting', '4.6', 'all teams'] },
      { bad: ['greeting', '4.1', 'other form'] },
      { bad: ['Verification', '#DIV/0!', '?'], good: ['Verification', '3.1', 'Team 2'] },
      { bad: ['Resolution', '4.0', '?'], good: ['Resolution', '4.0', 'steady'] },
      { bad: ['Overall', '3.9 ??', 'mixed forms'], good: ['Overall', 'by program', 'same rubric'] },
    ],
    mark: [2, 1],
    badNote: 'so who needs coaching?',
    goodNote: 'one item, one team',
    tie: [['Evaluations in the source', '312'], ['Evaluations in the report', '312'], ['Difference', '0']],
  },
  'contact-center-wfm-reporting': {
    tab: 'WFM',
    quote: 'Occupancy spiked. In which interval? Good question.',
    file: 'schedule vs states.xlsx',
    head: ['Interval', 'Scheduled', 'Occupancy'],
    rows: [
      { bad: ['9:00', '42', '97% !!'], good: ['9:00', '42', '97%, 6 short'] },
      { bad: ['9:00 CST', '42', 'same one?'] },
      { bad: ['9:30', '#N/A', '91%'], good: ['9:30', '44', '91%'] },
      { bad: ['10:00', '45', '?'], good: ['10:00', '45', '84%'] },
      { bad: ['Adherence', '88% / 93%', 'depends'], good: ['Adherence', '91%', 'one definition'] },
    ],
    mark: [0, 2],
    badNote: 'what happened at nine?',
    goodNote: 'you can see the half hour',
    tie: [['Scheduled hours in WFM', '1,284'], ['Scheduled hours in the report', '1,284'], ['Difference', '0']],
  },
};
