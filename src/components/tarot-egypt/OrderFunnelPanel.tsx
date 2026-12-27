'use client';

import {ArrowUpRight, GitBranch, PackageCheck, XCircle} from 'lucide-react';
import type {Lang} from '@/lib/tarot-egypt/content';
import type {OrderFunnel} from '@/lib/tarot-egypt/order-funnel-model';
import {tx} from './LiveShared';

export function OrderFunnelPanel({locale, report, onNavigate}: {
  locale: Lang;
  report: OrderFunnel;
  onNavigate?: () => void;
}) {
  const t = (ar: string, en: string) => tx(locale, ar, en);
  const number = new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-GB');
  const percent = new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    style: 'percent', maximumFractionDigits: 1,
  });
  const stages = [
    {label: t('طلبات جديدة', 'Orders created'), value: report.created},
    {label: t('تم التأكيد', 'Reached confirmation'), value: report.confirmed},
    {label: t('بدأ التجهيز', 'Reached processing'), value: report.processing},
    {label: t('تم الإكمال', 'Reached completion'), value: report.completed},
  ];
  return (
    <section aria-label={t('مسار الطلبات', 'Order lifecycle funnel')}
      className="rounded-2xl border border-[#E5DDEB] bg-white p-4 sm:p-6 space-y-5 min-w-0">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-medium text-[#806335]">
            <GitBranch size={17} aria-hidden="true"/> {t('رحلة الطلب', 'ORDER JOURNEY')}
          </p>
          <h3 className="mt-2 font-serif text-xl text-[#160F24]">{t('مسار الطلبات', 'Order lifecycle funnel')}</h3>
          <p className="mt-2 text-sm text-[#655B6B]">
            {t('الطلبات المنشأة خلال الفترة المحددة والمراحل التي وصلت إليها حتى الآن.', 'Orders created in the selected period and milestones reached to date.')}
          </p>
        </div>
        {onNavigate&&<button type="button" onClick={onNavigate}
          className="min-h-11 inline-flex items-center gap-2 rounded-xl border px-3 text-sm hover:border-[#806335] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#806335]">
          {t('إدارة الطلبات', 'Manage orders')} <ArrowUpRight size={16} aria-hidden="true"/>
        </button>}
      </header>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ol className="space-y-4 min-w-0">
          {stages.map((stage, index) => {
            const ratio = report.created ? stage.value / report.created : 0;
            return (
              <li key={index} className="space-y-2">
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <span>{stage.label}</span>
                  <span className="flex gap-3 items-baseline tabular-nums">
                    <strong>{number.format(stage.value)}</strong>
                    <span className="text-[#655B6B]">{report.created ? percent.format(ratio) : '—'}</span>
                  </span>
                </div>
                <div aria-hidden="true" className="h-3 rounded-full bg-[#F4F1F7] overflow-hidden">
                  <div className="h-full rounded-full bg-[#4C2C69] motion-safe:transition-[width] motion-safe:duration-300" style={{width: Math.min(100, ratio * 100) + '%'}}/>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
          <div className="rounded-xl bg-[#F7F2E9] p-3 min-w-0">
            <PackageCheck size={20} className="text-[#806335]" aria-hidden="true"/>
            <p className="mt-2 text-xs">{t('وصلت للشحن', 'Reached shipping')}</p>
            <strong className="mt-1 block text-xl tabular-nums">{number.format(report.shipped)}</strong>
          </div>
          <div className="rounded-xl bg-[#F4F1F7] p-3 min-w-0">
            <XCircle size={20} className="text-[#655B6B]" aria-hidden="true"/>
            <p className="mt-2 text-xs">{t('ملغاة حالياً', 'Currently cancelled')}</p>
            <strong className="mt-1 block text-xl tabular-nums">{number.format(report.cancelled)}</strong>
          </div>
        </div>
      </div>
      {!report.created && <p role="status" className="text-sm text-[#655B6B]">{t('لا توجد طلبات في الفترة.', 'No orders in this period.')}</p>}
      <p className="text-xs leading-6 text-[#655B6B]">
        {t('تظل المراحل السابقة محسوبة بعد الإلغاء. الشحن اختياري. هذه مؤشرات تشغيلية وليست تحويلات الزوار أو الإيرادات المحصلة.', 'Reached milestones remain counted after cancellation. Shipping is optional. These are operational metrics, not visitor conversions or collected revenue.')}
      </p>
    </section>
  );
}
