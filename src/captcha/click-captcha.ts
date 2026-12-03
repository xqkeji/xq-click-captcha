import {
  BaseCaptcha,
  CanvasSurface,
  CaptchaAdapter,
  loadImage,
  type CaptchaContext,
  type CaptchaData,
  type CaptchaHooks,
  type TrackPoint,
} from 'xq-captcha-core';
import { DEFAULT_BG, resolveOptions, type Options } from './core/options';
import { BOUND_ATTR, CLS, SEL } from './core/selectors';
import { ClickHandler } from './click/click-handler';
import { MarkerRenderer } from './click/marker-renderer';
import { Ripple } from './click/ripple';
import { buildModal, LOADING_SPEC } from './ui/template';

const HOOKS: CaptchaHooks = {
  logPrefix: 'xq-click-captcha',
  type: 'click',
  defaultOptions: resolveOptions({}),
  shell: {
    modal: SEL.modal,
    content: SEL.content,
    shakeClass: CLS.shake,
    messages: { msgOk: SEL.msgOk, msgError: SEL.msgError },
    refresh: SEL.refresh,
    hint: SEL.hint,
    boundAttr: BOUND_ATTR,
  },
  loading: LOADING_SPEC,
  // 通过态沿用实心 btn-success（摘掉 btn-outline-primary），呼吸点类名是本包自有的。
  trigger: {
    selector: SEL.trigger,
    classes: { ripple: CLS.triggerPulse, success: 'btn-success', successSolid: true },
  },
};

/**
 * 点选类型的适配器：画布几何、序号标记、波纹与点击输入。
 * 弹窗骨架、加载遮罩、反馈条、守卫与轮次状态机全部由 core 提供，
 * 答案通过 `ctx.commit()` 交回内核，本类不直接发校验请求。
 */
class ClickAdapter extends CaptchaAdapter {
  private canvas!: CanvasSurface;
  private markers!: MarkerRenderer;
  private ripple!: Ripple;
  private click!: ClickHandler;

  override bindContext(ctx: CaptchaContext): void {
    super.bindContext(ctx);
    // core 只有一张背景画布；换图时用 visibility 收起，舞台高度才不会塌。
    this.canvas = new CanvasSurface(ctx.dom, ctx.state, { selectors: [SEL.image], hide: 'visibility' });
    this.markers = new MarkerRenderer(ctx.dom, this.canvas);
    this.ripple = new Ripple(ctx.dom);
    this.click = new ClickHandler(ctx.dom, ctx.state, this.markers, this.ripple, () => ctx.commit());
  }

  buildModal(): HTMLElement {
    return buildModal(this.ctx.options as Options);
  }

  override attach(): void {
    this.click.attach();
  }

  override detach(): void {
    this.click.detach();
  }

  override destroy(): void {
    this.markers.dispose();
  }

  reset(): void {
    this.click.reset();
    this.markers.clear();
  }

  /**
   * 换图前的清理刻意不调 `super.prepareRefresh()`：默认实现里的 reset()
   * 会立刻抹掉徽标，而这里要让上一轮的点位淡出 260ms 再清空。
   */
  override prepareRefresh(): void {
    this.click.reset();
    this.markers.fadeOut();
    this.ripple.clear();
    this.canvas.setVisible(false);
    this.canvas.clear();
    this.ctx.loading.show();
  }

  async render(data: CaptchaData): Promise<void> {
    const { state } = this.ctx;
    state.imgWidth = data.bg_width || DEFAULT_BG.width;
    state.imgHeight = data.bg_height || DEFAULT_BG.height;
    this.click.expect(data.char_count);
    this.ctx.setHint(data.hint ?? (this.ctx.options as Options).hintText);
    this.canvas.resize(state.imgWidth, state.imgHeight);
    this.ctx.emitRefresh();

    const image = await loadImage(data.image_base64);
    // 解码失败时让异常抛给门面：本轮判失败、遮罩转错误态，不会画出一张空图。
    this.canvas.setVisible(true);
    this.canvas.measure();
    this.canvas.drawBackground(image);
    this.markers.clear();
    state.imgLoaded = true;
    this.ctx.loading.hide();
  }

  collectAnswer(): Record<string, unknown> {
    return { points: this.click.samples };
  }

  override markFailures(): void {
    this.markers.markErrors(this.click.samples);
  }

  /** 本轮已采集的点击坐标。 */
  get points(): TrackPoint[] {
    return this.click.samples;
  }
}

/**
 * 文字点选验证码前端门面。
 * 公开 API 与轮次状态机由 xq-captcha-core 的 BaseCaptcha 提供。
 */
export class ClickCaptcha extends BaseCaptcha {
  private readonly clickAdapter: ClickAdapter;

  constructor(options: Partial<Options> = {}) {
    const adapter = new ClickAdapter();
    super(adapter, HOOKS, options);
    this.clickAdapter = adapter;
  }

  /** 本轮已采集的点击坐标（图片像素系），供宿主演示与自测查看。 */
  getClickPoints(): TrackPoint[] {
    return this.clickAdapter.points;
  }
}
