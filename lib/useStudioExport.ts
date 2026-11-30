import React, { useCallback, useState } from 'react';
import { toBlob, toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  StudioAspectRatio,
  StudioBrandkitId,
  StudioSplitMode,
  StudioTemplateId,
} from '../types';
import { ASPECT_RATIO_SPECS } from './studioBrandkits';
import { useFeedback } from '../components/FeedbackProvider';

export type StudioExportAction = 'png' | 'copy' | 'pdf' | 'pack' | null;

interface UseStudioExportParams {
  artboardRef: React.RefObject<HTMLDivElement | null>;
  aspectRatio: StudioAspectRatio;
  kitId: StudioBrandkitId;
  templateId: StudioTemplateId;
  orgName: string;
  scopeSlug: string;
  teamCount: number;
  currentSplit: StudioSplitMode;
  onTempSwitch: (template: StudioTemplateId, split: StudioSplitMode) => void;
}

const sanitizeSlug = (raw: string): string =>
  raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'fraglab';

const waitForPaint = async (): Promise<void> => {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  );
  await new Promise<void>((resolve) => setTimeout(resolve, 80));
};

export const useStudioExport = ({
  artboardRef,
  aspectRatio,
  kitId,
  templateId,
  orgName,
  scopeSlug,
  teamCount,
  currentSplit,
  onTempSwitch,
}: UseStudioExportParams) => {
  const { showToast } = useFeedback();
  const [exportingAction, setExportingAction] =
    useState<StudioExportAction>(null);

  const spec = ASPECT_RATIO_SPECS[aspectRatio];

  const buildFilename = useCallback(
    (tpl: StudioTemplateId, suffix?: string) => {
      const org = sanitizeSlug(orgName);
      const scope = sanitizeSlug(scopeSlug);
      const extra = suffix ? `_${sanitizeSlug(suffix)}` : '';
      return `${org}_${scope}_${tpl}${extra}_${kitId}_${aspectRatio.replace(':', 'x')}`;
    },
    [orgName, scopeSlug, kitId, aspectRatio]
  );

  const getCaptureOptions = useCallback(
    () => ({
      width: spec.width,
      height: spec.height,
      pixelRatio: 2,
      cacheBust: true,
      style: {
        transform: 'none',
        transformOrigin: 'top left',
      },
    }),
    [spec.width, spec.height]
  );

  const triggerDownload = (dataUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();
  };

  const downloadPng = useCallback(async () => {
    const node = artboardRef.current;
    if (!node || exportingAction) return;
    setExportingAction('png');
    try {
      await waitForPaint();
      const dataUrl = await toPng(node, getCaptureOptions());
      triggerDownload(dataUrl, `${buildFilename(templateId)}.png`);
      showToast('Exported 2× PNG graphic.', 'success');
    } catch (err) {
      console.error('Studio PNG export failed:', err);
      showToast('Failed to render PNG graphic.', 'error');
    } finally {
      setExportingAction(null);
    }
  }, [
    artboardRef,
    exportingAction,
    getCaptureOptions,
    buildFilename,
    templateId,
    showToast,
  ]);

  const copyImageToClipboard = useCallback(async () => {
    const node = artboardRef.current;
    if (!node || exportingAction) return;
    setExportingAction('copy');
    try {
      await waitForPaint();
      const blob = await toBlob(node, getCaptureOptions());
      if (!blob) throw new Error('Empty image blob');

      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof ClipboardItem !== 'undefined'
      ) {
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob }),
        ]);
        showToast('Graphic copied to clipboard — ready to paste.', 'success');
      } else {
        throw new Error('Clipboard image API unavailable');
      }
    } catch (err) {
      console.warn('Clipboard copy unavailable, falling back to PNG:', err);
      try {
        const dataUrl = await toPng(node, getCaptureOptions());
        triggerDownload(dataUrl, `${buildFilename(templateId)}.png`);
        showToast(
          'Browser blocked clipboard image write — downloaded PNG instead.',
          'info'
        );
      } catch {
        showToast('Unable to copy or export image.', 'error');
      }
    } finally {
      setExportingAction(null);
    }
  }, [
    artboardRef,
    exportingAction,
    getCaptureOptions,
    buildFilename,
    templateId,
    showToast,
  ]);

  const downloadPdf = useCallback(async () => {
    const node = artboardRef.current;
    if (!node || exportingAction) return;
    setExportingAction('pdf');
    try {
      await waitForPaint();
      const dataUrl = await toPng(node, getCaptureOptions());
      const pdf = new jsPDF({
        orientation: spec.width >= spec.height ? 'landscape' : 'portrait',
        unit: 'px',
        format: [spec.width, spec.height],
      });
      pdf.addImage(dataUrl, 'PNG', 0, 0, spec.width, spec.height);
      pdf.save(`${buildFilename(templateId)}.pdf`);
      showToast('Exported PDF graphic.', 'success');
    } catch (err) {
      console.error('Studio PDF export failed:', err);
      showToast('Failed to export PDF.', 'error');
    } finally {
      setExportingAction(null);
    }
  }, [
    artboardRef,
    exportingAction,
    getCaptureOptions,
    spec.width,
    spec.height,
    buildFilename,
    templateId,
    showToast,
  ]);

  const exportPack = useCallback(async () => {
    const node = artboardRef.current;
    if (!node || exportingAction) return;
    setExportingAction('pack');
    const prevTemplate = templateId;
    const prevSplit = currentSplit;

    const queue: Array<{
      tpl: StudioTemplateId;
      split: StudioSplitMode;
      suffix?: string;
    }> =
      teamCount > 8
        ? [
            { tpl: 'standings', split: '1-8', suffix: 'ranks-1-8' },
            { tpl: 'standings', split: '9-16', suffix: 'ranks-9-16' },
            { tpl: 'mvp', split: 'all', suffix: 'mvp-fraggers' },
          ]
        : [
            { tpl: 'standings', split: 'all', suffix: 'standings' },
            { tpl: 'mvp', split: 'all', suffix: 'mvp-fraggers' },
          ];

    try {
      for (const item of queue) {
        onTempSwitch(item.tpl, item.split);
        await waitForPaint();
        const currentNode = artboardRef.current;
        if (!currentNode) continue;
        const dataUrl = await toPng(currentNode, getCaptureOptions());
        triggerDownload(dataUrl, `${buildFilename(item.tpl, item.suffix)}.png`);
        await new Promise<void>((r) => setTimeout(r, 160));
      }
      showToast(`Exported ${queue.length}-card graphics pack.`, 'success');
    } catch (err) {
      console.error('Studio pack export failed:', err);
      showToast('Pack export interrupted.', 'error');
    } finally {
      onTempSwitch(prevTemplate, prevSplit);
      setExportingAction(null);
    }
  }, [
    artboardRef,
    exportingAction,
    templateId,
    currentSplit,
    teamCount,
    onTempSwitch,
    getCaptureOptions,
    buildFilename,
    showToast,
  ]);

  return {
    exportingAction,
    downloadPng,
    copyImageToClipboard,
    downloadPdf,
    exportPack,
  };
};
