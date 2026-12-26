import {
  Button, IconChevronDownOutlineRegular, IconChevronRightOutlineRegular,
  IconChevronUpOutlineRegular, IconFolderOpenOutlineRegular, IconTerminalOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import { createElement as h, useEffect, useRef, useState } from 'react'
import { workspaceUnc } from './workspace-unc.js'
import { workspaceRemote } from './workspace-remote.js'

const seat = 'sidebar.footer.action'
export const inject = ['slots', 'locale', 'uiWorkspace', 'workspaces', 'remote', 'remote.execHostOption']

function value(result) {
  if (!result.ok) throw new Error(result.error?.message ?? 'Request failed')
  return result.value
}

export async function apply(ctx) {
  const dispose = await ctx.remote.$mount(workspaceRemote)
  const ui = ctx.inject([...inject, 'remote.nexusRemoteWorkspace'], scope => {
    const vi = navigator.language.startsWith('vi')
    const label = vi ? 'Thêm Workspace từ xa' : 'Add remote workspace'
    const events = new EventTarget()
    const show = () => events.dispatchEvent(new Event('open'))
    function Overlay() {
      const [open, setOpen] = useState(false)
      useEffect(() => {
        const display = () => setOpen(true)
        events.addEventListener('open', display)
        return () => events.removeEventListener('open', display)
      }, [])
      return open ? h(FolderDialog, { ctx: scope, vi, label, close: () => setOpen(false) }) : null
    }
    scope.slots.inject('shell.overlay', () => scope.slots.register(
      { name: 'shell.overlay', id: 'nexus.remote-workspace' }, Overlay,
    ))
    scope.slots.inject(seat, () => scope.slots.register(
      { name: seat, id: 'nexus.remote-workspace', order: 300 },
      ({ wide }) => h(RemoteWorkspace, { ctx: scope, wide, label, show }),
    ))
  })
  return async () => {
    await ui.dispose()
    await dispose()
  }
}

function RemoteWorkspace({ ctx, wide, label, show }) {
  const anchor = useRef(null)
  const [attached, setAttached] = useState(false)
  useEffect(() => {
    const sidebar = anchor.current.closest(':has([data-sidebar-workspace-header])') ?? document.body
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.nexusWorkspace = wide ? 'wide' : 'rail'
    button.title = label
    button.setAttribute('aria-label', label)
    button.onclick = show
    const ns = 'http://www.w3.org/2000/svg'
    const icon = document.createElementNS(ns, 'svg')
    icon.setAttribute('viewBox', '0 0 24 24')
    icon.setAttribute('width', '16')
    icon.setAttribute('height', '16')
    icon.setAttribute('aria-hidden', 'true')
    const path = document.createElementNS(ns, 'path')
    path.setAttribute('d', 'M11 20H6a5 5 0 0 1-1-10 7 7 0 0 1 13.7-1.5A5 5 0 0 1 22 13M17 13v9m-4.5-4.5h9')
    path.setAttribute('fill', 'none')
    path.setAttribute('stroke', 'currentColor')
    path.setAttribute('stroke-width', '1.8')
    path.setAttribute('stroke-linecap', 'round')
    icon.append(path)
    button.append(icon)
    const place = () => {
      const header = sidebar.querySelector('[data-sidebar-workspace-header]')
      const local = header && Array.from(header.querySelectorAll('button')).find(
        item => item.getAttribute('aria-label') === ctx.locale.bind('workspace')('workspace.add'),
      )
      if (local) {
        button.className = local.className
        if (local.nextElementSibling !== button) local.after(button)
      } else {
        button.remove()
      }
      setAttached(Boolean(local))
    }
    const observer = new MutationObserver(place)
    observer.observe(sidebar, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-label'] })
    place()
    return () => {
      observer.disconnect()
      button.remove()
    }
  }, [ctx, label, wide, show])
  return h('div', { ref: anchor, style: { display: 'contents' } },
    h('style', null, `
      [data-sidebar-workspace-header]:not(:has([aria-expanded="true"])) div:has(> [data-nexus-workspace="wide"]) { max-width: 92px }
      [data-sidebar-workspace-header] div:has(> [data-nexus-workspace="rail"]) { flex-direction: column }
    `),
    !attached && h('button', { type: 'button', title: label, 'aria-label': label, onClick: show }, wide ? label : '+'))
}

function FolderDialog({ ctx, vi, label, close }) {
  const dialog = useRef(null)
  const request = useRef(null)
  const [hosts, setHosts] = useState([])
  const [handle, setHandle] = useState('')
  const [folder, setFolder] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const [creating, setCreating] = useState(false)
  const [reload, setReload] = useState(0)
  const [failedBrowse, setFailedBrowse] = useState(null)

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
    setBusy(true)
    setError('')
    const controller = new AbortController()
    request.current = controller
    Promise.resolve().then(async () => {
      const hosts = value(await ctx.remote.nexusRemoteWorkspace.hosts())
      if (controller.signal.aborted) return
      setHosts(hosts.filter(host => host.handle.startsWith('wsl-') && host.displayName.startsWith('WSL: ')))
    }).catch(reason => { if (!controller.signal.aborted) setError(reason.message) })
      .finally(() => { if (!controller.signal.aborted) setBusy(false) })
    return () => request.current?.abort()
  }, [ctx, vi, reload])

  async function browse(host, path) {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    setError('')
    setFailedBrowse(null)
    try {
      const listing = value(await ctx.remote.execHostOption.listDirectories(host, path, controller.signal))
      if (!controller.signal.aborted) {
        setFolder(listing)
        dialog.current.querySelector('nav')?.focus()
      }
    } catch (reason) {
      if (!controller.signal.aborted) {
        setFailedBrowse({ host, path })
        setError(reason.message)
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  async function create() {
    const host = hosts.find(item => item.handle === handle)
    if (busy || !host || !folder) return
    setCreating(true)
    setBusy(true)
    setError('')
    try {
      const path = workspaceUnc(host.displayName.slice('WSL: '.length), folder.path)
      const workspace = await ctx.workspaces.create({ path })
      close()
      ctx.uiWorkspace.startSession(workspace.workspaceId, { agentPreset: 'nexus-remote-dev' })
    } catch (reason) {
      setCreating(false)
      setError(reason.message)
      setBusy(false)
    }
  }

  const parent = folder?.crumbs.at(-2)
  const up = vi ? 'Thư mục cha' : 'Parent folder'
  const empty = !hosts.length ? (vi ? 'Không có distro WSL khả dụng.' : 'No WSL distros available.')
    : !folder ? (vi ? 'Chọn môi trường để duyệt thư mục.' : 'Select an environment to browse folders.')
    : (vi ? 'Không có thư mục con.' : 'No subfolders.')
  const retry = failedBrowse ? () => browse(failedBrowse.host, failedBrowse.path)
    : !hosts.length ? () => setReload(n => n + 1) : null

  return h('dialog', {
    ref: dialog, className: 'nexus-picker', 'aria-label': label,
    onCancel: event => { event.preventDefault(); if (!creating) close() },
  },
  h('style', null, `
    dialog.nexus-picker {
      --line: 1px solid var(--dsw-alias-border-l2);
      --muted: var(--dsw-alias-label-secondary);
      margin: auto; padding: clamp(12px, 3vmin, 20px); width: min(500px, 94vw);
      max-width: 96vw; max-height: 94dvh; overflow: auto; overscroll-behavior: contain;
      box-sizing: border-box; border: var(--line); border-radius: 16px; text-align: left;
      background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary);
      font: inherit; font-size: 14px; line-height: 1.45; box-shadow: 0 18px 60px #0003;
      overflow-wrap: anywhere;
    }
    .nexus-picker::backdrop { background: var(--dsw-alias-bg-mask-1, #0006) }
    .nexus-picker h2 { font-size: 17px; font-weight: 600; margin: 0 0 16px }
    .nexus-picker label { display: grid; gap: 6px; font-size: 13px; font-weight: 500 }
    .nexus-picker label span { position: relative; display: flex; align-items: center; min-width: 0 }
    .nexus-picker label svg { position: absolute; pointer-events: none; color: var(--muted) }
    .nexus-picker label svg:first-child { left: 12px }
    .nexus-picker label svg:last-child { right: 12px }
    .nexus-picker select {
      appearance: none; box-sizing: border-box; width: 100%; min-width: 0; padding: 0 36px;
      height: 38px; border: var(--line); border-radius: 10px; cursor: pointer;
      background: var(--dsw-alias-bg-layer-1); color: inherit; font: inherit; font-size: 14px;
      text-overflow: ellipsis; white-space: nowrap; overflow: hidden;
    }
    .nexus-picker select:enabled:hover { background: var(--dsw-alias-interactive-bg-hover) }
    .nexus-picker select:focus-visible { outline: 2px solid var(--dsw-alias-link); outline-offset: 1px }
    .nexus-picker option { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary) }
    @supports (appearance: base-select) {
      .nexus-picker select, .nexus-picker select::picker(select) { appearance: base-select }
      .nexus-picker select { align-items: center }
      .nexus-picker select::picker-icon { display: none }
      .nexus-picker select::picker(select) {
        margin-block: 4px; border: var(--line); border-radius: 12px; padding: 4px;
        background: var(--dsw-alias-bg-layer-2); box-shadow: 0 8px 28px #0002;
        max-height: 40dvh; max-width: 92vw; width: anchor-size(width); box-sizing: border-box;
      }
      .nexus-picker option { padding: 9px; border-radius: 8px; white-space: normal; overflow-wrap: anywhere }
      .nexus-picker option:is(:hover,:focus-visible,:checked) { background: var(--dsw-alias-interactive-bg-hover) }
    }
    .nexus-picker section {
      display: flex; flex-direction: column; border: var(--line); margin-top: 14px;
      border-radius: 12px; height: clamp(94px, 100dvh - 255px, 286px); overflow: hidden;
    }
    .nexus-picker header {
      display: flex; align-items: center; gap: 6px; padding: 5px 10px 5px 6px;
      border-bottom: var(--line); background: var(--dsw-alias-bg-layer-1); font-size: 13px;
    }
    .nexus-picker header button { padding: 0; width: 28px; flex: none }
    .nexus-picker header bdi { white-space: nowrap; overflow: auto; scrollbar-width: thin }
    .nexus-picker nav { flex: 1; min-height: 0; overflow: auto; padding: 4px; overscroll-behavior: contain }
    .nexus-picker nav:focus { outline: none }
    .nexus-picker nav .nexus-directory {
      width: 100%; display: flex; justify-content: start; gap: 10px; padding: 0 10px; text-align: left;
    }
    .nexus-directory bdi { overflow: hidden; white-space: nowrap; text-overflow: ellipsis }
    .nexus-directory svg { flex: none; color: var(--dsw-alias-link) }
    .nexus-directory svg:last-child { margin-left: auto; color: var(--muted) }
    .nexus-picker .nexus-status {
      display: flex; flex-direction: column; align-items: center; justify-content: safe center;
      gap: 8px; min-height: 100%; text-align: center; color: var(--muted); font-size: 13px;
    }
    .nexus-picker [role=alert] { color: var(--dsw-alias-label-error) }
    .nexus-picker footer { display: flex; flex-wrap: wrap; gap: 8px; justify-content: end; margin-top: 16px }
    @media (max-height: 390px) {
      .nexus-picker h2 { margin-bottom: 8px }
      .nexus-picker section, .nexus-picker footer { margin-top: 8px }
    }
    @media (max-height: 310px) {
      dialog.nexus-picker { padding: 8px 12px }
      .nexus-picker label { display: flex; align-items: center }
      .nexus-picker label span { flex: 1 }
      .nexus-picker section { height: max(82px, 94dvh - 152px) }
    }
    @media (prefers-reduced-motion: no-preference) {
      dialog.nexus-picker[open] { animation: nexus-enter 140ms ease-out }
      .nexus-picker select, .nexus-directory { transition: background-color 120ms }
      @keyframes nexus-enter { from { opacity: 0; transform: translateY(4px) } }
    }
  `),
  h('h2', null, label),
  h('label', null, vi ? 'Môi trường' : 'Environment',
    h('span', null, h(IconTerminalOutlineRegular, { size: 17 }),
      h('select', {
        value: handle, disabled: creating || !hosts.length,
        title: hosts.find(host => host.handle === handle)?.displayName,
        onChange: event => {
          const host = event.currentTarget.value
          setHandle(host)
          setFolder(null)
          void browse(host)
        },
      }, h('option', { value: '', disabled: true, hidden: true }, vi ? 'Chọn distro WSL' : 'Choose a WSL distro'),
      ...hosts.map(host => h('option', { key: host.handle, value: host.handle }, host.displayName))),
      h(IconChevronDownOutlineRegular, { size: 16 }))),
  h('section', null,
    folder && h('header', null,
      h(Button, { size: 'sm', disabled: busy || !parent, title: up, 'aria-label': up,
        onClick: () => void browse(handle, parent.path) }, h(IconChevronUpOutlineRegular, { size: 16 })),
      h('bdi', { title: folder.path, dir: 'ltr' }, folder.path)),
    h('nav', { tabIndex: -1, 'aria-label': vi ? 'Thư mục con' : 'Subfolders', 'aria-busy': busy },
      (busy || error || !folder?.directories.length)
        ? h('div', { className: 'nexus-status', role: error ? 'alert' : 'status' },
          busy ? (vi ? 'Đang xử lý…' : 'Working…') : error || empty,
          !busy && folder && error && h(Button, { size: 'sm', onClick: () => {
            setFailedBrowse(null)
            setError('')
          } }, vi ? 'Quay lại' : 'Back'),
          !busy && retry && h(Button, { variant: 'outline', size: 'sm', onClick: retry }, vi ? 'Thử lại' : 'Retry'))
        : folder.directories.map(entry => h(Button, {
          key: entry.path, className: 'nexus-directory', title: entry.name,
          onClick: () => void browse(handle, entry.path),
        }, h(IconFolderOpenOutlineRegular, { size: 17 }), h('bdi', null, entry.name),
        h(IconChevronRightOutlineRegular, { size: 14 }))))),
  h('footer', null,
    h(Button, { variant: 'outline', disabled: creating, onClick: close }, vi ? 'Hủy' : 'Cancel'),
    h(Button, { variant: 'primary', disabled: busy || !folder || Boolean(failedBrowse), onClick: create },
      vi ? 'Tạo Workspace' : 'Create workspace')))
}
