import { buildModalShell, DEFAULT_BG, el, type LoadingSpec, type ModalShellSpec } from 'xq-captcha-core';
import type { Options } from '../core/options';
import { CLS, SEL } from '../core/selectors';

/** 标题节点 id：根节点的 aria-labelledby 与标题自身共用。 */
const TITLE_ID = 'xq-captcha-modal-title';

/**
 * 加载遮罩的结构声明：显隐与失败态的状态机在 core 的 Loading 里，
 * 这里只提供本包的类名与文案。
 */
export const LOADING_SPEC: LoadingSpec = {
  selector: SEL.loading,
  spinnerClass: 'spinner-border spinner-border-sm text-primary',
  srLabel: '加载中...',
  errorClass: CLS.loadingError,
  hiddenClass: CLS.hidden,
};

/**
 * 点选包的画布舞台：遮罩 + 背景画布 + 序号标记层 + 提示条。
 * 标记层与画布同尺寸同位置：徽标用百分比定位，天然跟随画布缩放。
 * 节点类名一律从 SEL 派生，命名空间只在 selectors.ts 声明一次。
 * 舞台同时是反馈条的容器（core 的 messages.container），条才贴得住画布下沿。
 */
function buildStage(options: Options): { stage: HTMLElement; hint: HTMLElement } {
  const stage = el('div', 'xq-captcha-stage position-relative w-100');

  const loading = el(
    'div',
    `${SEL.loading.slice(1)} position-absolute top-0 start-0 w-100 h-100 z-3 d-flex align-items-center justify-content-center rounded ${CLS.hidden}`,
    { role: 'status' },
  );

  const image = el('canvas', `${SEL.image.slice(1)} d-block w-100 h-auto rounded`, {
    width: String(DEFAULT_BG.width),
    height: String(DEFAULT_BG.height),
    'aria-label': '验证码图片',
  });

  const markerLayer = el('div', `${SEL.markerLayer.slice(1)} position-absolute top-0 start-0 w-100 h-100 pe-none`, {
    'aria-hidden': 'true',
  });

  stage.append(loading, image, markerLayer);

  const hint = el('div', `alert alert-primary ${SEL.hint.slice(1)} small text-center mt-2 mb-0`, { role: 'status' });
  hint.textContent = options.hintText;

  return { stage, hint };
}

/**
 * 弹窗骨架完全复用 core 的 Bootstrap Modal 构造（遮罩、焦点陷阱、ESC 关闭、
 * body 滚动锁定都交给 Bootstrap Modal JS），本包只声明差异部分。
 */
export function shellSpec(options: Options): ModalShellSpec {
  const { stage, hint } = buildStage(options);

  return {
    id: SEL.modal.slice(1),
    kind: 'click',
    rootClass: SEL.modal.slice(1),
    rootAttrs: {
      tabindex: '-1',
      'aria-labelledby': TITLE_ID,
      'aria-hidden': 'true',
    },
    title: '安全验证',
    titleId: TITLE_ID,
    // 关闭按钮走 Bootstrap 的 data-bs-dismiss，hide.bs.modal 由 core 上报为用户关闭。
    close: { mode: 'dismiss' },
    body: { top: [stage, hint] },
    // 类名里的 xq-captcha-message 是两包共用的浮层规则；绝对定位后 mt-* 不参与布局，故不带。
    messages: {
      container: stage,
      error: `alert alert-danger fade xq-captcha-message ${SEL.msgError.slice(1)} small text-center mb-0`,
      ok: `alert alert-success fade xq-captcha-message ${SEL.msgOk.slice(1)} small text-center mb-0`,
    },
    footerClass: 'xq-captcha-footer',
    copyrightClass: 'xq-captcha-copyright me-auto text-secondary small text-decoration-none',
    refresh: {
      class: `btn btn-sm btn-outline-secondary ${SEL.refresh.slice(1)}`,
      text: '↻',
      title: '刷新',
    },
  };
}

export function buildModal(options: Options): HTMLElement {
  return buildModalShell(options, shellSpec(options));
}
