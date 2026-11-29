import { readSnapshot, widgetView } from '../lib/widgetSnapshot';
import { renderHoje } from './HojeADois';

export async function widgetTaskHandler(props) {
  if (props.widgetAction === 'WIDGET_CLICK' || props.widgetAction === 'WIDGET_DELETED') return;
  props.renderWidget(renderHoje(widgetView(await readSnapshot())));
}
