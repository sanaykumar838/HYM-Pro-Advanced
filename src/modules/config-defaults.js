/**
 * HYM Pro defaults and guarded localStorage helpers.
 * Values are kept compatible with the original dss_v2_cfg / dss_v2_ses keys.
 */
export const DEFAULT_CONFIG={post:'6752',vil:'রুপসী',br:'শাহজাদপুর শাখা',rel:'ইসলাম',thm:'frost',sc:100};export const DEFAULT_SESSION={mCnt:null,fCnt:null,totMem:0,fM:0,hasFor:false,trBen:false,rooms:2,lpg:0,hasChild:false};

export const readStorage = (k,fb)=>{try{return Object.assign({},fb,JSON.parse(localStorage.getItem(k)||'null')||{});}catch{return Object.assign({},fb);}};
export const writeStorage = (k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
