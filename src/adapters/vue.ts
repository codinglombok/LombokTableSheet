import { defineComponent, h, onMounted, onBeforeUnmount, watch, ref, type PropType } from 'vue';
import type { TableOptions, TableDensity } from './dom.js';
import type { SheetDensity } from './sheet.js';
import { LombokTable } from './dom.js';
import { LombokSheet } from './sheet.js';
import type { Workbook } from '../core/model.js';

/** Thin Vue 3 wrapper: mounts the framework-agnostic LombokTable into a div ref.
 *  Structural props (workbook/template/locale/sheetName/density) rebuild the
 *  instance; `data` changes flow through setData. */
export const LombokTableVue = defineComponent({
  name: 'LombokTableVue',
  props: {
    data: { type: Array as PropType<TableOptions['data']>, default: undefined },
    columns: { type: Array as PropType<string[]>, default: undefined },
    workbook: { type: Object as PropType<Workbook>, default: undefined },
    template: { type: String, default: 'plain' },
    locale: { type: String, default: 'en-US' },
    sheetName: { type: String, default: undefined },
    density: { type: String as PropType<TableDensity>, default: undefined },
  },
  setup(props) {
    const containerRef = ref<HTMLDivElement | null>(null);
    let instance: LombokTable | null = null;

    const build = () => {
      if (!containerRef.value) return;
      instance = new LombokTable(containerRef.value, {
        data: props.data, columns: props.columns, workbook: props.workbook,
        template: props.template, locale: props.locale, sheetName: props.sheetName,
        density: props.density,
      });
    };

    onMounted(build);

    watch(
      () => [props.workbook, props.template, props.locale, props.sheetName, props.density],
      () => build(),
    );
    watch(
      () => props.data,
      (newData) => { if (instance && newData) instance.setData(newData, props.columns); },
    );
    watch(
      () => props.columns,
      (newColumns) => { if (instance && props.data) instance.setData(props.data, newColumns); },
    );

    onBeforeUnmount(() => { instance = null; });

    return () => h('div', { ref: containerRef });
  },
});

/** Thin Vue 3 wrapper around the editable LombokSheet. Emits `cellChange`
 *  with `(row: number, col: number)`; structural props rebuild the instance. */
export const LombokSheetVue = defineComponent({
  name: 'LombokSheetVue',
  props: {
    workbook: { type: Object as PropType<Workbook>, required: true },
    sheetName: { type: String, default: undefined },
    locale: { type: String, default: undefined },
    density: { type: String as PropType<SheetDensity>, default: undefined },
    readOnly: { type: Boolean, default: false },
  },
  emits: ['cellChange'],
  setup(props, { emit }) {
    const containerRef = ref<HTMLDivElement | null>(null);
    let instance: LombokSheet | null = null;

    const build = () => {
      if (!containerRef.value) return;
      instance = new LombokSheet(containerRef.value, {
        workbook: props.workbook, sheetName: props.sheetName, locale: props.locale,
        density: props.density, readOnly: props.readOnly,
      });
      instance.on('cellChange', (row: number, col: number) => emit('cellChange', row, col));
    };

    onMounted(build);

    watch(
      () => [props.workbook, props.sheetName, props.locale, props.density, props.readOnly],
      () => build(),
    );

    onBeforeUnmount(() => { instance = null; });

    return () => h('div', { ref: containerRef });
  },
});
