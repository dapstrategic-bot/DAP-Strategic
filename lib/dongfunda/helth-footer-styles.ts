// Footer rules from the DongFunda homepage.
export const dongFundaFooterStyles = `
  .dap-footer a { text-decoration:none}
  .dap-footer a:hover { text-decoration:underline}
  .dap-footer { background:#050a14; border-top:1px solid #263249; padding:52px 28px 36px; color:#9baabd; font-size:16px; max-width:none; width:100%; text-align:left}
  .dap-footer-inner { max-width:1400px; margin:auto}
  .dap-footer-grid { display:grid; grid-template-columns:2fr 1fr 1fr; gap:65px}
  .dap-footer-grid h3 { font-size:17px; color:#f5f7fc; margin:0 0 23px; font-weight:700}
  .dap-footer-grid>div>a { display:block; color:#9baabd; margin:0 0 13px; line-height:1.7}
  .dap-footer-grid .follow-heading { margin-top:24px; margin-bottom:13px}
  .dap-footer-brand>a>strong { font-size:34px; color:#f5f7fc; font-weight:700; display:block; line-height:1.2}
  .dap-df-lockup { display:flex; align-items:center; gap:9px; margin:10px 0 22px 95px}
  .dap-df-lockup img { width:43px; height:43px; object-fit:contain; background:white; border-radius:50%}
  .dap-df-lockup b { font-size:16px; letter-spacing:3px; color:#9ac0f7}
  .dap-footer-brand p { margin-top:25px; color:#9baabd; font-size:16px}
  .dap-footer-bottom { border-top:1px solid #293549; padding-top:32px; margin-top:39px; display:flex; align-items:center; justify-content:space-between; gap:30px}
  .dap-footer-bottom p { margin:0; font-size:14px}
  .dap-footer-bottom>div { display:flex; gap:22px}
  .dap-footer-bottom a { color:#9baabd; font-size:14px}
  @media(max-width:1000px) {
    .dap-footer-grid { grid-template-columns:1.25fr 1fr 1.2fr; gap:30px}
    .dap-footer-brand>a>strong { font-size:26px}
    .dap-df-lockup { margin-left:30px}
  }
  @media(max-width:720px) {
    .dap-footer { padding:35px 22px 28px}
    .dap-footer-grid { grid-template-columns:1fr 1fr; gap:32px 20px}
    .dap-footer-brand { grid-column:1/-1}
    .dap-footer-brand>a>strong { font-size:30px}
    .dap-df-lockup { margin-left:45px}
    .dap-footer-grid h3 { font-size:16px; margin-bottom:17px}
    .dap-footer-grid>div>a { font-size:13px; overflow-wrap:anywhere}
    .dap-footer-brand p { font-size:14px}
    .dap-footer-bottom { flex-direction:column; align-items:start; gap:18px; padding-top:23px; margin-top:25px}
    .dap-footer-bottom p,.dap-footer-bottom a { font-size:12px}
  }
`;
