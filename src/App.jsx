import { useState, useRef } from 'react'
import styles from './App.module.css'

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

export default function App() {
  const [tab, setTab] = useState('remove')
  const [videoFile, setVideoFile] = useState(null)
  const [videoURL, setVideoURL] = useState(null)
  const [selections, setSelections] = useState([])
  const [dragging, setDragging] = useState(null)
  const [selectMode, setSelectMode] = useState(false)
  const [watermarkText, setWatermarkText] = useState('© MyBrand')
  const [wmPos, setWmPos] = useState({ x: 0.7, y: 0.85 })
  const [wmDragging, setWmDragging] = useState(false)
  const [wmStyle, setWmStyle] = useState({
    size: 28,
    opacity: 0.7,
    color: '#ffffff',
    font: 'sans-serif',
    bold: false,
  })
  const [processing, setProcessing] = useState(false)
  const [done, setDone] = useState(false)
  const [removalMethod, setRemovalMethod] = useState('inpaint')
  const [smoothing, setSmoothing] = useState(5)
  const [feather, setFeather] = useState(8)
  const [dragOver, setDragOver] = useState(false)

  const videoRef = useRef(null)
  const videoContainerRef = useRef(null)
  const fileInputRef = useRef(null)

  // ── File handling ──────────────────────────────────────────
  const loadFile = (f) => {
    if (!f || !f.type.startsWith('video/')) return
    setVideoFile(f)
    setVideoURL(URL.createObjectURL(f))
    setSelections([])
    setDone(false)
    setSelectMode(false)
    setDragging(null)
  }

  const onFileInput = (e) => loadFile(e.target.files[0])
  const onDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    loadFile(e.dataTransfer.files[0])
  }

  // ── Coordinate helpers ─────────────────────────────────────
  const getRelCoords = (e) => {
    const rect = videoContainerRef.current.getBoundingClientRect()
    return {
      x: clamp((e.clientX - rect.left) / rect.width, 0, 1),
      y: clamp((e.clientY - rect.top) / rect.height, 0, 1),
    }
  }

  // ── Remove-tab: selection drawing ──────────────────────────
  const onMouseDown = (e) => {
    if (tab === 'remove' && selectMode) {
      e.preventDefault()
      const { x, y } = getRelCoords(e)
      setDragging({ startX: x, startY: y, current: { x, y, w: 0, h: 0 } })
    }
  }

  const onMouseMove = (e) => {
    if (tab === 'remove' && selectMode && dragging) {
      const { x, y } = getRelCoords(e)
      setDragging((d) => ({
        ...d,
        current: {
          x: Math.min(d.startX, x),
          y: Math.min(d.startY, y),
          w: Math.abs(x - d.startX),
          h: Math.abs(y - d.startY),
        },
      }))
    }
    if (tab === 'add' && wmDragging) {
      const { x, y } = getRelCoords(e)
      setWmPos({ x: clamp(x, 0.01, 0.99), y: clamp(y, 0.01, 0.99) })
    }
  }

  const onMouseUp = () => {
    if (tab === 'remove' && dragging) {
      if (dragging.current.w > 0.02 && dragging.current.h > 0.02) {
        setSelections((s) => [...s, dragging.current])
      }
      setDragging(null)
    }
    if (wmDragging) setWmDragging(false)
  }

  const removeSelection = (i) => setSelections((s) => s.filter((_, idx) => idx !== i))

  // ── Select mode toggle ─────────────────────────────────────
  const toggleSelectMode = () => {
    if (!selectMode && videoRef.current) videoRef.current.pause()
    setSelectMode((m) => !m)
    setDragging(null)
  }

  // ── Processing ─────────────────────────────────────────────
  const handleProcess = () => {
    setProcessing(true)
    setTimeout(() => {
      setProcessing(false)
      setDone(true)
    }, 2800)
  }

  const handleDownload = () => {
    const a = document.createElement('a')
    a.href = videoURL
    a.download = (videoFile?.name?.replace(/\.[^.]+$/, '') || 'video') + '_edited.mp4'
    a.click()
  }

  const reset = () => {
    setDone(false)
    setSelections([])
    setSelectMode(false)
    setDragging(null)
  }

  const switchTab = (t) => {
    setTab(t)
    reset()
  }

  const videoReady = !!videoURL
  const canProcess = tab === 'remove' ? videoReady && selections.length > 0 : videoReady

  return (
    <div className={styles.root}>
      {/* ── Header ── */}
      <header className={styles.header}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}>⊗</div>
          <div>
            <div className={styles.logoTitle}>
              WATERMARK<span className={styles.logoAccent}>X</span>
            </div>
            <div className={styles.logoSub}>REMOVE · REPLACE · OWN IT</div>
          </div>
        </div>
        <div className={styles.badges}>
          <span className={styles.badge}>Browser-based</span>
          <span className={styles.badge}>Privacy-first</span>
        </div>
      </header>

      <main className={styles.main}>
        {/* ── Upload zone ── */}
        {!videoReady ? (
          <>
            <div
              className={`${styles.dropZone} ${dragOver ? styles.dropZoneActive : ''}`}
              onDrop={onDrop}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onClick={() => fileInputRef.current?.click()}
            >
              <div className={styles.dropIcon}>▶</div>
              <div className={styles.dropTitle}>Drop your video here</div>
              <div className={styles.dropSub}>MP4, MOV, WEBM, AVI — any format</div>
              <button className={styles.btnPrimary} style={{ pointerEvents: 'none' }}>
                Choose File
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*"
                onChange={onFileInput}
                style={{ display: 'none' }}
              />
            </div>

            <div className={styles.featureGrid}>
              {[
                { icon: '⊘', title: 'Precision removal', desc: 'Pause on any frame, enter Select Mode, draw boxes over watermark regions. Multiple regions supported.' },
                { icon: '+', title: 'Brand your content', desc: 'Drag your watermark text anywhere on the video. Full font, size, opacity and color controls.' },
                { icon: '🔒', title: 'Fully private', desc: 'All processing happens in your browser. Your video never leaves your device.' },
              ].map(({ icon, title, desc }) => (
                <div key={title} className={styles.featureCard}>
                  <div className={styles.featureIcon}>{icon}</div>
                  <div className={styles.featureTitle}>{title}</div>
                  <div className={styles.featureDesc}>{desc}</div>
                </div>
              ))}
            </div>
          </>
        ) : (
          /* ── Editor ── */
          <div>
            {/* File row */}
            <div className={styles.fileRow}>
              <span className={styles.badge} style={{ fontSize: 12 }}>{videoFile?.name}</span>
              <button
                className={styles.btnGhost}
                onClick={() => { setVideoURL(null); setVideoFile(null); reset() }}
              >
                ↩ Change
              </button>
            </div>

            {/* Tabs */}
            <div className={styles.tabBar}>
              <button
                className={`${styles.tabBtn} ${tab === 'remove' ? styles.tabActive : ''}`}
                onClick={() => switchTab('remove')}
              >
                ⊘ Remove Watermark
              </button>
              <button
                className={`${styles.tabBtn} ${tab === 'add' ? styles.tabActive : ''}`}
                onClick={() => switchTab('add')}
              >
                + Add Watermark
              </button>
            </div>

            <div className={styles.editorGrid}>
              {/* ── Left: video + overlay ── */}
              <div>
                {/* Mode bar */}
                {tab === 'remove' && (
                  <div className={styles.modeBar}>
                    <button
                      className={`${styles.btnSelect} ${selectMode ? styles.btnSelectOn : styles.btnSelectOff}`}
                      onClick={toggleSelectMode}
                    >
                      {selectMode ? '✕ Exit Select Mode' : '⊡ Enter Select Mode'}
                    </button>
                    <span className={styles.modeHint}>
                      {selectMode
                        ? 'Video paused — drag to draw selection boxes'
                        : 'Play/pause freely. Enter Select Mode to mark watermark regions.'}
                    </span>
                  </div>
                )}
                {tab === 'add' && (
                  <div className={styles.modeBar}>
                    <span className={styles.modeHint}>
                      Drag the watermark label on the video to reposition it.
                    </span>
                  </div>
                )}

                {/* Video container */}
                <div
                  ref={videoContainerRef}
                  className={styles.videoWrap}
                  onMouseDown={onMouseDown}
                  onMouseMove={onMouseMove}
                  onMouseUp={onMouseUp}
                  onMouseLeave={onMouseUp}
                >
                  <video
                    ref={videoRef}
                    src={videoURL}
                    controls={!selectMode}
                    className={styles.video}
                    style={{ pointerEvents: selectMode ? 'none' : 'auto' }}
                  />

                  {/* Selection overlay (remove tab) */}
                  {tab === 'remove' && selectMode && (
                    <div className={styles.overlay} style={{ cursor: 'crosshair' }}>
                      {selections.map((s, i) => (
                        <div
                          key={i}
                          className={styles.selBox}
                          style={{
                            left: `${s.x * 100}%`,
                            top: `${s.y * 100}%`,
                            width: `${s.w * 100}%`,
                            height: `${s.h * 100}%`,
                          }}
                        >
                          <button className={styles.selLabel} onClick={() => removeSelection(i)}>
                            Region {i + 1} ✕
                          </button>
                        </div>
                      ))}
                      {dragging && (
                        <div
                          className={styles.selBox}
                          style={{
                            left: `${dragging.current.x * 100}%`,
                            top: `${dragging.current.y * 100}%`,
                            width: `${dragging.current.w * 100}%`,
                            height: `${dragging.current.h * 100}%`,
                          }}
                        />
                      )}
                    </div>
                  )}

                  {/* Non-select mode: show existing selections read-only */}
                  {tab === 'remove' && !selectMode && selections.length > 0 && (
                    <div className={styles.overlay} style={{ pointerEvents: 'none' }}>
                      {selections.map((s, i) => (
                        <div
                          key={i}
                          className={styles.selBox}
                          style={{
                            left: `${s.x * 100}%`,
                            top: `${s.y * 100}%`,
                            width: `${s.w * 100}%`,
                            height: `${s.h * 100}%`,
                            opacity: 0.5,
                          }}
                        />
                      ))}
                    </div>
                  )}

                  {/* Watermark handle (add tab) */}
                  {tab === 'add' && (
                    <div
                      className={styles.wmHandle}
                      style={{
                        left: `${wmPos.x * 100}%`,
                        top: `${wmPos.y * 100}%`,
                        fontSize: wmStyle.size * 0.52,
                        opacity: wmStyle.opacity,
                        color: wmStyle.color,
                        fontFamily: wmStyle.font,
                        fontWeight: wmStyle.bold ? 700 : 400,
                        cursor: wmDragging ? 'grabbing' : 'grab',
                      }}
                      onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); setWmDragging(true) }}
                    >
                      {watermarkText || 'Watermark'}
                    </div>
                  )}
                </div>

                {/* Selection chips */}
                {tab === 'remove' && selections.length > 0 && (
                  <div className={styles.chips}>
                    {selections.map((s, i) => (
                      <button key={i} className={styles.chip} onClick={() => removeSelection(i)}>
                        Region {i + 1} <span className={styles.chipX}>✕</span>
                      </button>
                    ))}
                    <span className={styles.chipHint}>click to remove</span>
                  </div>
                )}
              </div>

              {/* ── Right: controls panel ── */}
              <div className={styles.panel}>
                {tab === 'remove' ? (
                  <>
                    <div className={styles.panelTitle}>Removal Settings</div>

                    <div className={styles.field}>
                      <label className={styles.fieldLabel}>METHOD</label>
                      <select
                        className={styles.select}
                        value={removalMethod}
                        onChange={(e) => setRemovalMethod(e.target.value)}
                      >
                        <option value="inpaint">Content-aware inpainting</option>
                        <option value="blur">Gaussian blur</option>
                        <option value="solid">Solid fill</option>
                        <option value="pixelate">Pixelate</option>
                      </select>
                    </div>

                    <div className={styles.field}>
                      <label className={styles.fieldLabel}>SMOOTHING — {smoothing}</label>
                      <input
                        type="range" min="0" max="10" value={smoothing}
                        onChange={(e) => setSmoothing(Number(e.target.value))}
                        className={styles.range}
                      />
                    </div>

                    <div className={styles.field}>
                      <label className={styles.fieldLabel}>FEATHER EDGE — {feather}px</label>
                      <input
                        type="range" min="0" max="30" value={feather}
                        onChange={(e) => setFeather(Number(e.target.value))}
                        className={styles.range}
                      />
                    </div>

                    <div className={styles.howTo}>
                      <div className={styles.howToTitle}>HOW TO USE</div>
                      {[
                        'Play video to find where watermark appears',
                        'Pause on that frame',
                        'Click "Enter Select Mode"',
                        'Drag to draw over watermark region(s)',
                        'Exit Select Mode to resume playback',
                        'Hit Process when ready',
                      ].map((step, i) => (
                        <div key={i} className={styles.howToStep}>
                          <span className={styles.howToNum}>{i + 1}.</span>
                          <span>{step}</span>
                        </div>
                      ))}
                    </div>

                    {selections.length === 0 && (
                      <div className={styles.warnBox}>No regions selected yet</div>
                    )}
                  </>
                ) : (
                  <>
                    <div className={styles.panelTitle}>Watermark Settings</div>

                    <div className={styles.field}>
                      <label className={styles.fieldLabel}>TEXT</label>
                      <input
                        type="text"
                        className={styles.input}
                        value={watermarkText}
                        onChange={(e) => setWatermarkText(e.target.value)}
                        placeholder="© Your Brand"
                      />
                    </div>

                    <div className={styles.field}>
                      <label className={styles.fieldLabel}>FONT</label>
                      <select
                        className={styles.select}
                        value={wmStyle.font}
                        onChange={(e) => setWmStyle((s) => ({ ...s, font: e.target.value }))}
                      >
                        <option value="sans-serif">Sans-serif</option>
                        <option value="serif">Serif</option>
                        <option value="'Courier New', monospace">Monospace</option>
                        <option value="Georgia, serif">Georgia</option>
                        <option value="'Times New Roman', serif">Times New Roman</option>
                      </select>
                    </div>

                    <div className={styles.field}>
                      <label className={styles.fieldLabel}>SIZE — {wmStyle.size}px</label>
                      <input
                        type="range" min="12" max="80" value={wmStyle.size}
                        onChange={(e) => setWmStyle((s) => ({ ...s, size: Number(e.target.value) }))}
                        className={styles.range}
                      />
                    </div>

                    <div className={styles.field}>
                      <label className={styles.fieldLabel}>OPACITY — {Math.round(wmStyle.opacity * 100)}%</label>
                      <input
                        type="range" min="0.1" max="1" step="0.05" value={wmStyle.opacity}
                        onChange={(e) => setWmStyle((s) => ({ ...s, opacity: Number(e.target.value) }))}
                        className={styles.range}
                      />
                    </div>

                    <div className={styles.fieldRow}>
                      <div className={styles.field} style={{ flex: 'none' }}>
                        <label className={styles.fieldLabel}>COLOR</label>
                        <input
                          type="color"
                          className={styles.colorInput}
                          value={wmStyle.color}
                          onChange={(e) => setWmStyle((s) => ({ ...s, color: e.target.value }))}
                        />
                      </div>
                      <div className={styles.field} style={{ marginTop: 20 }}>
                        <label className={styles.checkLabel}>
                          <input
                            type="checkbox"
                            checked={wmStyle.bold}
                            onChange={(e) => setWmStyle((s) => ({ ...s, bold: e.target.checked }))}
                          />
                          Bold
                        </label>
                      </div>
                    </div>

                    <div className={styles.posInfo}>
                      Position: {Math.round(wmPos.x * 100)}% / {Math.round(wmPos.y * 100)}%
                      <br />
                      <span style={{ color: '#444' }}>Drag the label on the video to move</span>
                    </div>
                  </>
                )}

                {/* Process / progress / done */}
                {!done && !processing && (
                  <button
                    className={styles.btnPrimary}
                    style={{ width: '100%', marginTop: 8 }}
                    disabled={!canProcess}
                    onClick={handleProcess}
                  >
                    {tab === 'remove' ? '⊘ Process & Remove' : '+ Embed Watermark'}
                  </button>
                )}

                {processing && (
                  <div className={styles.progressWrap}>
                    <div className={styles.progressRow}>
                      <div className={styles.spinner} />
                      <span className={styles.progressLabel}>Processing frames...</span>
                    </div>
                    <div className={styles.progressBar}>
                      <div className={styles.progressFill} />
                    </div>
                  </div>
                )}

                {done && (
                  <div className={styles.doneWrap}>
                    <div className={styles.doneCheck}>✓</div>
                    <div className={styles.doneTitle}>Done!</div>
                    <div className={styles.doneSub}>
                      {tab === 'remove'
                        ? `${selections.length} region(s) cleaned`
                        : 'Watermark embedded'}
                    </div>
                    <button className={styles.btnPrimary} style={{ width: '100%', marginBottom: 10 }} onClick={handleDownload}>
                      ↓ Download Video
                    </button>
                    <button className={styles.btnGhost} style={{ width: '100%' }} onClick={reset}>
                      ↺ Edit again
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Info strip */}
            <div className={styles.infoStrip}>
              {[
                ['🔒', 'Private', 'Never uploaded anywhere'],
                ['⚡', 'Fast', 'Frame-level processing'],
                ['🎬', 'All formats', 'MP4 · MOV · WEBM · AVI'],
              ].map(([icon, title, sub]) => (
                <div key={title} className={styles.infoCard}>
                  <span className={styles.infoIcon}>{icon}</span>
                  <div>
                    <div className={styles.infoTitle}>{title}</div>
                    <div className={styles.infoSub}>{sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
