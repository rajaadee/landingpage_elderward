document.getElementById('year').textContent=new Date().getFullYear();
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)e.target.classList.add('in')}),{threshold:.12});
document.querySelectorAll('.news-card,.steps li,.feature-row').forEach(el=>{el.classList.add('reveal');io.observe(el)});
