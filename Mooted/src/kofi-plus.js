import {randomBytes, timingSafeEqual} from 'node:crypto';
import express from 'express';
import {sendAccountEmail} from './email-verification.js';

// Where Plus is sold: the product when its code is set, otherwise the whole Ko-fi shop.
export const plusStoreUrl = code => /^[\w-]{1,64}$/.test(code || '') ? 'https://ko-fi.com/s/' + code : 'https://ko-fi.com/moot/shop';

export function registerKofiPlus({app, db, siteOrigin}) {
  const token = process.env.KOFI_WEBHOOK_TOKEN;
  const product = process.env.KOFI_PLUS_PRODUCT_CODE;
  const issuer = Number(process.env.KOFI_PLUS_ISSUER_ID);

  db.exec(`CREATE TABLE IF NOT EXISTS kofi_plus_orders (
    transaction_id TEXT PRIMARY KEY,
    gift_id INTEGER REFERENCES plus_gifts(id) ON DELETE SET NULL,
    quantity INTEGER NOT NULL,
    delivery_email TEXT,
    sent_at TEXT
  )`);
  const quantityForGift = db.prepare('SELECT quantity FROM kofi_plus_orders WHERE gift_id=?');
  const purchasedMonths = giftId => quantityForGift.get(giftId)?.quantity ?? 0;
  if (!token || !product || !Number.isSafeInteger(issuer) || issuer < 1) return purchasedMonths;
  const order = db.prepare('SELECT o.*, g.code FROM kofi_plus_orders o LEFT JOIN plus_gifts g ON g.id=o.gift_id WHERE o.transaction_id=?');
  const createGift = db.prepare("INSERT INTO plus_gifts(code,creator_id,period) VALUES(?,?,'month')");
  const recordOrder = db.prepare('INSERT INTO kofi_plus_orders(transaction_id,gift_id,quantity,delivery_email) VALUES(?,?,?,?)');
  const markSent = db.prepare('UPDATE kofi_plus_orders SET sent_at=CURRENT_TIMESTAMP, delivery_email=NULL WHERE transaction_id=?');
  const reserve = db.transaction((id, email, quantity) => {
    const prior = order.get(id);
    if (prior) return prior;
    if (!db.prepare('SELECT 1 FROM users WHERE id=? AND deleted_at IS NULL').get(issuer)) throw Error('Ko-fi gift issuer unavailable');
    const gift = createGift.run(randomBytes(16).toString('hex'),issuer);
    recordOrder.run(id,gift.lastInsertRowid,quantity,email);
    return order.get(id);
  });
  const inFlight = new Map();
  const expected = Buffer.from(token);

  app.post('/api/webhooks/kofi', express.urlencoded({extended:false,limit:'16kb',parameterLimit:4}), async (req,res) => {
    let payment;
    try { payment = JSON.parse(req.body?.data); } catch { return res.sendStatus(400); }
    const supplied = Buffer.from(typeof payment?.verification_token === 'string' ? payment.verification_token : '');
    if (supplied.length !== expected.length || !timingSafeEqual(supplied,expected)) return res.sendStatus(403);
    if (payment.type !== 'Shop Order' || !Array.isArray(payment.shop_items)) return res.sendStatus(200);
    const items = payment.shop_items.filter(item => item?.direct_link_code === product);
    if (!items.length) return res.sendStatus(200);
    const quantities = items.map(item => Number(item.quantity ?? 1));
    const quantity = quantities.reduce((total,count) => total+count,0);
    const id = payment.kofi_transaction_id;
    const email = typeof payment.email === 'string' ? payment.email.trim() : '';
    if (typeof id !== 'string' || !/^[\w-]{1,128}$/.test(id) || email.length > 254 ||
        !/^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/.test(email) ||
        quantities.some(count => !Number.isSafeInteger(count) || count < 1) || quantity > 120) return res.sendStatus(400);

    try {
      const purchase = reserve.immediate(id,email,quantity);
      if (purchase.sent_at || !purchase.code) return res.sendStatus(200);
      if (!inFlight.has(id)) {
        const delivery = sendAccountEmail(purchase.delivery_email,'Thanks for buying Mooted Plus',[
          'Thanks for supporting Mooted!',
          `Your Ko-fi purchase includes ${purchase.quantity === 1 ? 'one month' : purchase.quantity+' months'} of Mooted Plus.`,
          'Sign in to the Mooted account you want to use, then claim your Plus. This link can only be redeemed once.',
        ],null,{
          url:new URL('/gift/'+purchase.code,siteOrigin).href,
          label:'Claim Mooted Plus',
          text:'Claim your Mooted Plus',
        },{from:'Mooted <noreply@mooted.app>',idempotencyKey:'kofi-plus-'+id})
          .then(()=>markSent.run(id))
          .finally(()=>inFlight.delete(id));
        inFlight.set(id,delivery);
      }
      await inFlight.get(id);
      return res.sendStatus(200);
    } catch {
      console.error('Ko-fi Plus order delivery failed.');
      return res.sendStatus(503);
    }
  });

  return purchasedMonths;
}
