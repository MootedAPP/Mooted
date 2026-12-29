// Numbers people read always use commas: 1,100 and 130,000, whatever country the browser is set to.
export const formatNumber=value=>(Number(value)||0).toLocaleString('en-GB');
