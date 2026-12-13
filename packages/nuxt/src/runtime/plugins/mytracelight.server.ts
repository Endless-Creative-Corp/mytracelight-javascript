import type { H3Event } from 'h3';
import type { NitroAppPlugin } from 'nitropack';
import type { NuxtRenderHTMLContext } from 'nuxt/app';
import { mytracelightCaptureErrorHook } from '../hooks/captureErrorHook';
import { addMyTraceLightPageMetaTags, recordRequestStart } from '../utils/pageMetaTags';

export default (nitroApp => {
  nitroApp.hooks.hook('error', mytracelightCaptureErrorHook);

  nitroApp.hooks.hook('request', recordRequestStart);
  nitroApp.hooks.hook('render:html', (html: NuxtRenderHTMLContext, { event }: { event: H3Event }) => {
    addMyTraceLightPageMetaTags(html.head, event);
  });
}) satisfies NitroAppPlugin;
