import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { TableOptions } from './dom.js';
import type { SheetOptions } from './sheet.js';
import { LombokTable } from './dom.js';
import { LombokSheet } from './sheet.js';

export interface LombokTableReactProps extends TableOptions {
  className?: string;
}

export interface LombokTableHandle {
  getInstance: () => LombokTable | null;
}

/** Thin React wrapper: mounts the framework-agnostic LombokTable into a div ref.
 *  Structural option changes remount; data changes go through setData.
 *  A ref gives hosts access to the imperative instance (getWorkbook, etc.). */
export const LombokTableReact = forwardRef<LombokTableHandle, LombokTableReactProps>(
  function LombokTableReact(props, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const instanceRef = useRef<LombokTable | null>(null);
    const { className, data, columns, workbook, template, locale, sheetName, density, stickyHeader, injectStyles } = props;

    useEffect(() => {
      if (!containerRef.current) return;
      instanceRef.current = new LombokTable(containerRef.current, { data, columns, workbook, template, locale, sheetName, density, stickyHeader, injectStyles });
      return () => {
        instanceRef.current = null;
      };
      // Only remount on structural option changes; data updates are handled below.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [workbook, template, locale, sheetName, density, stickyHeader, injectStyles]);

    useEffect(() => {
      if (instanceRef.current && data) {
        instanceRef.current.setData(data, columns);
      }
    }, [data, columns]);

    useImperativeHandle(ref, () => ({ getInstance: () => instanceRef.current }), []);

    return <div ref={containerRef} className={className} />;
  }
);

export interface LombokSheetReactProps extends SheetOptions {
  className?: string;
  onCellChange?: (row: number, col: number) => void;
}

export interface LombokSheetHandle {
  getInstance: () => LombokSheet | null;
}

/** Thin React wrapper around the editable LombokSheet. The onCellChange
 *  callback is read through a ref so a changed prop is honored without
 *  remounting (fixes the stale-closure registration). */
export const LombokSheetReact = forwardRef<LombokSheetHandle, LombokSheetReactProps>(
  function LombokSheetReact(props, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const instanceRef = useRef<LombokSheet | null>(null);
    const { className, workbook, sheetName, locale, density, readOnly, injectStyles, onCellChange } = props;
    const cellChangeRef = useRef(onCellChange);
    cellChangeRef.current = onCellChange;

    useEffect(() => {
      if (!containerRef.current) return;
      const instance = new LombokSheet(containerRef.current, { workbook, sheetName, locale, density, readOnly, injectStyles });
      instanceRef.current = instance;
      instance.on('cellChange', (row, col) => cellChangeRef.current?.(row, col));
      return () => {
        instanceRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [workbook, sheetName, locale, density, readOnly, injectStyles]);

    useImperativeHandle(ref, () => ({ getInstance: () => instanceRef.current }), []);

    return <div ref={containerRef} className={className} />;
  }
);
