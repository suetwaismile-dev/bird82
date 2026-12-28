/* ===== 回收站批量恢复（彻底删除保留逐条确认，防手滑）===== */
if(typeof document!=='undefined'){
  document.addEventListener('click',e=>{
    const b=e.target.closest('#trAll,#trUndel');
    if(!b||!member())return;
    const adm=ADMIN.includes(S.me);
    const ops=S.items.filter(i=>i.del&&(S.me===i.by||adm));
    if(b.id==='trAll'){
      const cur=S.trSel||[];
      S.trSel=cur.length===ops.length?[]:ops.map(i=>i.id);
      render();
      return;
    }
    const picked=(S.trSel||[]).map(find).filter(i=>i&&i.del&&(S.me===i.by||adm));
    if(!picked.length)return;
    if(b.id==='trUndel'){
      const at=nowStr();
      picked.forEach(it=>{
        it.del=null;
        it.hist.push({by:S.me,at,w:'批量从回收站恢复'});
        (S.undone||(S.undone=[])).unshift(it.id);
      });
      S.trSel=[];
      render();
      toast(`已批量恢复 ${picked.length} 条`);
    }
  });
  document.addEventListener('change',e=>{
    const t=e.target;
    if(t&&t.dataset&&t.dataset.trck){
      const id=+t.dataset.trck,s=new Set(S.trSel||[]);
      t.checked?s.add(id):s.delete(id);
      S.trSel=[...s];
      render();
    }
  });
}
