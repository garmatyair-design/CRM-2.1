// js/app.js (simplified but fully functional)
(() => {
  // DOM mount
  const app = document.getElementById('app');

  // Basic markup (you can paste the full form/table markup here; for brevity shown minimal)
  app.innerHTML = `
    <div class="card">
      <h2>Nueva Actividad</h2>
      <div>
        <input id="fecha" type="date" />
        <input id="proyecto" placeholder="Proyecto" />
        <input id="actividad" placeholder="Actividad" />
        <input id="valor" type="number" placeholder="Valor estimado" />
        <input id="prob" type="number" placeholder="Prob (%)" min="0" max="100" />
        <select id="estatusProyecto">
          <option>Prospecto</option><option>Negociación</option><option>Ganado</option><option>Perdido</option><option>On Hold</option>
        </select>
        <select id="tipo">
          <option>Administrativo</option><option>Revisión</option><option>Seguimiento</option><option>Cierre</option>
          <option>Planeación</option><option>Implementación</option><option>Soporte</option><option>Otro</option>
        </select>
        <select id="modo"><option>Oficina</option><option>Campo</option><option>Videollamada</option><option>Llamada</option></select>
        <select id="status"><option>To Do</option><option>In Progress</option><option>Blocked</option><option>Done</option></select>
        <button id="btnAdd">Agregar</button>
        <button id="btnExportXls">Exportar XLSX</button>
      </div>
    </div>
    <div class="card"><h2>Actividades</h2><div id="tableWrap"></div></div>
    <div class="card"><h2>Dashboard</h2><canvas id="chartStatus"></canvas><canvas id="chartPipelineModo"></canvas></div>
  `;

  // Data and storage layer
  const STORAGE_KEY = 'crm_web_data_v1';
  let datos = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');

  // Utilities
  const q = id => document.getElementById(id);
  const save = () => { localStorage.setItem(STORAGE_KEY, JSON.stringify(datos)); renderTable(); updateCharts(); updateKPIs(); }

  // Add
  q('btnAdd').addEventListener('click', () => {
    const row = {
      id: Date.now(),
      fecha: q('fecha').value || new Date().toISOString().slice(0,10),
      proyecto: q('proyecto').value.trim(),
      actividad: q('actividad').value.trim(),
      estatus: q('estatusProyecto').value,
      prob: Number(q('prob').value)||0,
      valor: Number(q('valor').value)||0,
      pipeline: (Number(q('valor').value)||0) * ((Number(q('prob').value)||0)/100),
      tipo: q('tipo').value,
      modo: q('modo').value,
      status: q('status').value
    };
    datos.unshift(row);
    save();
    // clear inputs
    ['fecha','proyecto','actividad','valor','prob'].forEach(id=>q(id).value='');
  });

  // Table render
  function renderTable(){
    const wrap = document.getElementById('tableWrap');
    if(!datos.length) { wrap.innerHTML = '<div>No hay registros</div>'; return; }
    let html = '<table style="width:100%;border-collapse:collapse"><thead><tr><th>Fecha</th><th>Proyecto</th><th>Act</th><th>Prob</th><th>Valor</th><th>Pipeline</th><th>Tipo</th><th>Modo</th><th>Status</th><th>Acc</th></tr></thead><tbody>';
    datos.forEach(d=>{
      html += `<tr>
        <td>${d.fecha}</td>
        <td>${escapeHtml(d.proyecto)}</td>
        <td>${escapeHtml(d.actividad)}</td>
        <td style="text-align:right">${d.prob}</td>
        <td style="text-align:right">${d.valor.toFixed(2)}</td>
        <td style="text-align:right">${d.pipeline.toFixed(2)}</td>
        <td>${d.tipo}</td><td>${d.modo}</td><td>${d.status}</td>
        <td><button data-id="${d.id}" class="del">Del</button></td>
      </tr>`;
    });
    html += '</tbody></table>';
    wrap.innerHTML = html;
    // attach delete handlers
    wrap.querySelectorAll('.del').forEach(b => b.addEventListener('click', e => {
      const id = Number(e.target.dataset.id);
      datos = datos.filter(r=>r.id!==id);
      save();
    }));
  }

  // Export XLSX (SheetJS)
  q('btnExportXls').addEventListener('click', () => {
    if(!datos.length) return alert('Sin datos');
    const aoa = [['Fecha','Proyecto','Actividad','Estatus Proyecto','Prob(%)','Valor','Pipeline','Tipo','Modo','Status']];
    datos.slice().reverse().forEach(r=> aoa.push([r.fecha,r.proyecto,r.actividad,r.estatus,r.prob,r.valor,r.pipeline,r.tipo,r.modo,r.status]));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    XLSX.utils.book_append_sheet(wb, ws, 'Agenda');
    XLSX.writeFile(wb, `Agenda_CRM_${new Date().toISOString().slice(0,10)}.xlsx`);
  });

  // Charts (quick)
  let chartStatus=null, chartPipelineModo=null;
  function updateCharts(){
    const ctx1 = document.getElementById('chartStatus').getContext('2d');
    const statusLabels = ['Done','In Progress','To Do','Blocked'];
    const counts = statusLabels.map(s => datos.filter(d=>d.status===s).length);
    if(chartStatus) chartStatus.destroy();
    chartStatus = new Chart(ctx1,{type:'pie',data:{labels:statusLabels, datasets:[{data:counts}]}, options:{responsive:true}});
    // pipeline by modo
    const modos = ['Oficina','Campo','Videollamada','Llamada'];
    const pipelines = modos.map(m => datos.filter(d=>d.modo===m).reduce((a,b)=>a+b.pipeline,0));
    const ctx2 = document.getElementById('chartPipelineModo').getContext('2d');
    if(chartPipelineModo) chartPipelineModo.destroy();
    chartPipelineModo = new Chart(ctx2,{type:'bar',data:{labels:modos,datasets:[{label:'Pipeline',data:pipelines}]}, options:{responsive:true,scales:{y:{beginAtZero:true}}}});
  }

  // KPIs (render simple)
  function updateKPIs(){
    // create or update a small KPI area if needed; omitted for brevity
  }

  function escapeHtml(s){ if(!s) return ''; return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  // init
  renderTable();
  updateCharts();
  updateKPIs();

  // OPTIONAL: if you want Firebase sync, import firebase scripts and call functions in storage-firebase.js
})();
