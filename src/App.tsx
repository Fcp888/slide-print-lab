import { useRef } from 'react'
import { Check, Download, FlaskConical, FolderPlus, ShieldCheck, X } from 'lucide-react'
import { PageQueue } from './components/PageQueue'
import { Preview } from './components/Preview'
import { Settings } from './components/Settings'
import { useWorkspace } from './hooks/useWorkspace'

export function App() {
  const w = useWorkspace()
  const pickerRef = useRef<HTMLInputElement>(null)
  const { t } = w
  const upload = () => pickerRef.current?.click()
  const pct =
    w.progress !== null && w.selected.length
      ? Math.round((w.progress / w.selected.length) * 100)
      : 0

  return (
    <div
      className="app"
      onDragOver={(e) => {
        e.preventDefault()
        if (e.dataTransfer.types.includes('Files') && !w.busy) w.setDragging(true)
      }}
      onDrop={(e) => {
        e.preventDefault()
        w.setDragging(false)
        if (!w.busy && e.dataTransfer.files.length) void w.load([...e.dataTransfer.files])
      }}
    >
      <header inert={w.busy}>
        <div className="brand">
          <img src="./mark.svg" alt="" />
          Slide Print <span>Lab</span>
        </div>
        <div className="private" data-offline={w.offline}>
          <ShieldCheck />
          {w.offline
            ? t('已支持离线 · 零上传', 'Offline ready · No uploads')
            : t('本地处理 · 零上传', 'Local only · No uploads')}
        </div>
        <button className="lang" onClick={() => w.setEn(!w.en)}>
          <b className={!w.en ? 'chosen' : ''}>中文</b> / <b className={w.en ? 'chosen' : ''}>EN</b>
        </button>
        <button
          className="primary"
          disabled={!w.selected.length || !w.geometry || w.busy}
          onClick={w.download}
        >
          <span className="stepBadge onPrimary">3</span>
          <Download />
          {t('导出 PDF', 'Export PDF')}
        </button>
      </header>
      <div className="workspace" inert={w.busy}>
        <PageQueue
          t={t}
          items={w.items}
          selectedCount={w.selected.length}
          currentId={w.id}
          position={w.pos}
          activeItem={w.item}
          sample={w.sample}
          range={w.range}
          setRange={w.setRange}
          onUpload={upload}
          onFiles={(files) => void w.load(files)}
          onDemo={() => void w.load()}
          onClear={w.clearQueue}
          onSelectRange={w.applySelection}
          onFocus={(nextId) => {
            w.setFocusId(nextId)
            w.setSheet(false)
          }}
          onToggleEnabled={(index, enabled) => w.editItem(index, { enabled })}
          onMove={w.reorderItems}
          pickerRef={pickerRef}
        />
        {w.item ? (
          <Preview
            t={t}
            item={w.item}
            selected={w.selected}
            sheet={w.sheet}
            setSheet={w.setSheet}
            layout={w.layout}
            filters={w.filters}
            position={w.pos}
            count={w.items.length}
            go={(n) => w.setFocusId(w.items[n].id)}
            reorder={(d) => w.reorderItems(w.pos, w.pos + d)}
            rotate={(d) => w.editItem(w.pos, { turn: (w.item.turn + d + 360) % 360 })}
            remove={w.removeCurrent}
          />
        ) : (
          <main className="empty">
            <div className="emptyCard">
              <button className="emptyDrop" onClick={upload}>
                <FolderPlus />
                <strong>{t('拖入 PPT 导出的 PDF 或图片', 'Drop slide PDF or images here')}</strong>
                <span>{t('点击选择文件，或直接将文件拖到窗口任意位置', 'Click to browse, or drop files anywhere in this window')}</span>
                <div className="formatPills">
                  <b>PDF</b>
                  <b>JPG</b>
                  <b>PNG</b>
                  <b>WebP</b>
                </div>
              </button>
              <button className="emptyDemo" onClick={() => void w.load()}>
                <FlaskConical />
                {t('一键试用示例课件（12 页）', 'Try Demo Lecture Deck (12 pages)')}
              </button>
              <div className="emptySteps">
                <span>1 {t('导入文件', 'Import')}</span>
                <span>→</span>
                <span>2 {t('选打印方案', 'Pick preset')}</span>
                <span>→</span>
                <span>3 {t('导出 PDF', 'Export PDF')}</span>
              </div>
              <small>{t('文件仅在浏览器本地处理，零上传、无需账号', 'Processed 100% locally in your browser — zero uploads')}</small>
            </div>
          </main>
        )}
        <Settings
          t={t}
          print={w.printTab}
          f={w.filters}
          filters={w.setFilters}
          l={w.layout}
          layout={w.setLayout}
          dpi={w.dpi}
          setDpi={w.setDpi}
          native={w.native}
          setNative={w.setNative}
          items={w.items}
          position={w.pos}
          setPreset={w.setPreset}
          resetOverrides={w.resetAllOverrides}
          applyQuickPreset={w.applyQuickPreset}
          canNative={w.eligible > 0}
          tab={w.switchTab}
          sideCount={w.sideCount}
          selectedCount={w.selected.length}
        />
      </div>
      <footer>
        <span>
          <i />
          {w.sample && w.item ? t('示例课件', 'Demo lecture') : t('离线工作台', 'Local workspace')}
        </span>
        <span>
          {[
            `${w.layout.paper} · ${w.orientation}`,
            t(`${w.nup} 合 1`, `${w.nup}-up`),
            `${w.sideCount} ${t('个印面', w.sideCount === 1 ? 'side' : 'sides')}`,
            w.quality,
          ].join(' / ')}
        </span>
      </footer>
      {w.dragging && (
        <div className="overlay drop" onDragLeave={(e) => e.currentTarget === e.target && w.setDragging(false)}>
          <FolderPlus />
          <strong>{t('松开以导入文件', 'Drop to import files')}</strong>
          <small>PDF / JPG / PNG / WebP</small>
        </div>
      )}
      {w.busy && (
        <div className="overlay">
          <div className="dialog">
            {w.progress === null ? (
              <>
                <div className="spinner" />
                {t('正在载入页面…', 'Loading pages…')}
              </>
            ) : (
              <>
                <strong>
                  {t('正在生成 PDF', 'Preparing PDF')} · {pct}%
                </strong>
                <small>
                  {w.progress} / {w.selected.length} {t('页', 'pages')}
                </small>
                <progress value={w.progress} max={w.selected.length} />
                <button className="cancelBtn" onClick={w.cancelExport}>
                  {t('取消导出', 'Cancel')}
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {(w.notice || !w.geometry) && (
        <div
          className={'toast ' + (!w.geometry ? 'error' : w.notice!.kind)}
          role={w.notice?.kind === 'error' || !w.geometry ? 'alert' : 'status'}
        >
          {w.notice?.kind === 'success' && <Check />}
          <span>
            {w.notice?.text ||
              t('边距或页面间距过大，请适当调小外边距或间距。', 'Margins or gap are too large for this paper. Reduce them to continue.')}
          </span>
          {w.notice?.action && (
            <button className="toastAction" onClick={w.notice.action.run}>
              {w.notice.action.label}
            </button>
          )}
          {w.notice && (
            <button className="toastClose" aria-label={t('关闭提示', 'Dismiss')} onClick={w.dismissNotice}>
              <X />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
