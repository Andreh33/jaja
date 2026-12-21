import web from './web.json';
import shop from './shop.json';
import tpv from './tpv.json';
import ops from './ops.json';
import objections from './objeciones.json';
import faq from './dudas.json';
import openers from './aperturas.json';

export const cases = { web, shop, tpv, ops };
export type Scene = typeof web;
export type Turn = Scene['turns'][number];
export type Choice = Turn['options'][number];
export const fieldGuide = { objections, faq, openers };
export * from './routing';
