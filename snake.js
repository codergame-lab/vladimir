const $ = selector => document.querySelector(selector)
const canvas = $('canvas'), ctx = canvas.getContext('2d')
const GRID = 20, CELL = canvas.width / GRID, MOVE_DELAY = 120
const art = new Image()
art.src = 'games.png'
let initialLength, snake, direction, turns, food, score, lastMove, state = 'intro'
let highscore = 0
try { highscore = Number(localStorage.getItem('snakeHighscore')) || 0 } catch {}
$('#best').textContent = $('#record').textContent = highscore

function startGame() {
  document.querySelectorAll('.points').forEach(label => label.remove())
  $('#intro').hidden = true
  $('#play').hidden = false
  snake = [{x:10,y:10},{x:9,y:10},{x:8,y:10}]
  initialLength = snake.length
  direction = {x:1,y:0}
  turns = []
  score = 0
  $('#score').textContent = score
  spawnFruit()
  resume()
}

function resume() {
  $('#overlay').hidden = true
  $('#pause').disabled = false
  state = 'playing'
  lastMove = performance.now()
  draw()
}

function stop(title, paused = false) {
  state = paused ? 'paused' : 'over'
  $('#pause').disabled = true
  $('#overlay').hidden = false
  $('h2').textContent = title
  $('#result').textContent = 'Poäng ' + score
  $('#again').textContent = paused ? 'Fortsätt' : 'Spela igen'
  $('#again').focus({preventScroll:true})
}

const fruits = {
  apple:     {name:'Äpple', points:1, weight:10},
  banana:    {name:'Banan', points:2, weight:3},
  blueberry: {name:'Blåbär', points:2, weight:3},
  raspberry: {name:'Hallon', points:3, weight:1}
}
$('#guide').textContent = Object.values(fruits).map(f => f.name+' +'+f.points).join(' · ')

function chooseFruit(previous) {
  const options = Object.keys(fruits).filter(kind => kind !== previous)
  const total = options.reduce((sum,kind) => sum + fruits[kind].weight, 0)
  let roll = Math.random()*total
  for (const kind of options) {
    roll -= fruits[kind].weight
    if (roll < 0) return kind
  }
}

function spawnFruit() {
  const occupied = new Set(snake.map(s => s.y * GRID + s.x))
  const free = []
  for (let i=0; i<GRID*GRID; i++) if (!occupied.has(i)) free.push(i)
  if (!free.length) return stop('Du vann!')
  const cell = free[Math.floor(Math.random()*free.length)]
  food = {kind:chooseFruit(food?.kind), x:cell%GRID, y:Math.floor(cell/GRID)}
}

function showPoints({x,y}, points) {
  const label = document.createElement('span')
  label.className = 'points'
  label.textContent = '+' + points
  label.style.left = Math.min(96, Math.max(4, (x + 0.5) / GRID * 100)) + '%'
  label.style.top = ((y + 0.5) / GRID * 100) + '%'
  if (y < 2) label.style.setProperty('--rise', '1.4em')
  label.onanimationend = () => label.remove()
  canvas.after(label)
}

function update() {
  direction = turns.shift() || direction
  const head = {x:snake[0].x+direction.x, y:snake[0].y+direction.y}
  if (head.x<0 || head.y<0 || head.x>=GRID || head.y>=GRID ||
      snake.some(s => s.x===head.x && s.y===head.y)) return stop('Spelet är slut')
  snake.unshift(head)
  if (head.x===food.x && head.y===food.y) {
    const points = fruits[food.kind].points
    score += points
    showPoints(food, points)
    $('#score').textContent = score
    if (score>highscore) {
      $('#record').textContent = highscore = score
      try { localStorage.setItem('snakeHighscore', highscore) } catch {}
    }
    spawnFruit()
  } else if (snake.length > initialLength + score) {
    snake.pop()
  }
  draw()
}

// Mirror the upper half of the head across the centre of the snout.
const headPixels = [
  '.....########.......',
  '...##gggggggg##.....',
  '..#ggll######ll#....',
  '.#glll#wwwwww#ll#...',
  '.#glll#wwwowoo#ll#..',
  '#gllgl#wwooooo#lly#.',
  '#gllgl#wwwoooo#lly#.',
  '#gllggl#wwwww#llggy#',
  '#gllgggl#####llllly#',
  '#gllgggllllllllllly#',
  '#gllgggllllllllllly#'
]
const palette = {'#':'#09240e',g:'#479a0a',l:'#a9ed12',h:'#eaff7b',w:'#fff',o:'#081515',y:'#ffdb44'}
function drawHead() {
  ctx.save()
  const radius = 24
  const center = n => Math.max(radius, Math.min(canvas.width-radius, n*CELL+CELL/2))
  ctx.translate(center(snake[0].x),center(snake[0].y))
  ctx.rotate(Math.atan2(direction.y,direction.x))
  ctx.strokeStyle='#ff4064'
  ctx.lineWidth=3
  ctx.stroke(new Path2D('M22 0 H30 L35 -4 M30 0 L35 4'))
  const edge = i => Math.round(i*radius/headPixels.length)-radius
  headPixels.forEach((row,y) => {
    for(let x=0;x<row.length;x++) {
      if(row[x]==='.') continue
      ctx.fillStyle=palette[row[x]]
      const w = edge(x+1)-edge(x), h = edge(y+1)-edge(y)
      ctx.fillRect(edge(x),edge(y),w,h)
      ctx.fillRect(edge(x),-edge(y+1),w,h)
    }
  })
  ctx.restore()
}

// Clip the apple directly from the site's original cover art.
const fruit = new Path2D('M452 95 L459 77 474 61 502 57 505 41 489 42 469 55 435 90 430 68 440 45 466 26 506 29 515 30 514 55 544 52 562 61 573 82 572 111 556 145 539 160 512 158 490 163 472 149 456 125Z')
function sprite(path,x,y,w,h,size) {
  ctx.save()
  ctx.scale(size/w,size/h)
  ctx.translate(-x-w/2,-y-h/2)
  ctx.clip(path)
  ctx.drawImage(art,0,0)
  ctx.restore()
}

const fruitColors = {
  '#':'#25152e', g:'#399a18', l:'#a7f331', w:'#fffce5',
  y:'#ffde19', o:'#ff9610', h:'#ffff85', t:'#734024',
  b:'#465bff', a:'#71cfff', d:'#3623ad', n:'#151558',
  r:'#ff255a', p:'#ff94bd', m:'#b20c52', v:'#650735'
}
const fruitPixels = {
  banana: [
    '..........##....',
    '.........#tt#...',
    '.........#ly#...',
    '..........#yy#..',
    '.........#hyy#..',
    '.........#wyy#..',
    '........#whyy#..',
    '.......#whyyyo#.',
    '......#hhyyoyo#.',
    '....##hhyyoyyo#.',
    '..##hhhyyoyyo#..',
    '##hyyyyoyyyo#...',
    '#tooooyyyoo#....',
    '.##yyyyoo##.....',
    '...######.......',
    '................'
  ],
  blueberry: [
    '..####....####..',
    '..#llg####gll#..',
    '...#glaaaabg#...',
    '....#awbnbbb#...',
    '....#abnnnbd#...',
    '....#bbbnbbd#...',
    '..####bbdd####..',
    '.#aaab####aaab#.',
    '#awwnbb##awwnbb#',
    '#abnnnbd#abbbbd#',
    '#bbbnbbd#bbbnbd#',
    '#dbbbbd#dbbbbd#.',
    '.#ddddn##ddddn#.',
    '..####..######..',
    '................',
    '................'
  ],
  raspberry: [
    '.......##.......',
    '...###.#g#.##...',
    '...#llggggll#...',
    '..##gglllggg##..',
    '.#pprvggrvgprm#.',
    '.#wrmvpprmvrrm#.',
    '.#rmvrwrmmvmmv#.',
    '.#vppmvmmvppmv#.',
    '.#rwrrvpprrmmv#.',
    '..#mmvrwrmvmv#..',
    '..#pprvmmvprm#..',
    '...#rmvppvrm#...',
    '....#vrrrmv#....',
    '.....#rmmv#.....',
    '......####......',
    '................'
  ]
}

function drawFruit() {
  const size = 48
  const center = n => Math.max(size/2, Math.min(canvas.width-size/2, (n+0.5)*CELL))
  ctx.save()
  ctx.translate(center(food.x),center(food.y))
  if (food.kind === 'apple') {
    sprite(fruit,429,25,145,139,size)
  } else {
    const rows = fruitPixels[food.kind]
    const pixel = size/rows.length
    rows.forEach((row,y) => {
      for (let x=0;x<row.length;x++) {
        if(row[x]==='.') continue
        ctx.fillStyle=fruitColors[row[x]]
        ctx.fillRect(x*pixel-size/2,y*pixel-size/2,pixel,pixel)
      }
    })
  }
  ctx.restore()
}

function draw() {
  ctx.clearRect(0,0,800,800)
  ctx.fillStyle = '#b7ffe610'
  for(let y=0;y<GRID;y++) for(let x=y%2;x<GRID;x+=2)
    ctx.fillRect(x*CELL,y*CELL,CELL,CELL)
  drawFruit()

  // Layer the belly, back and highlights along the same continuous path.
  const body = new Path2D()
  snake.forEach(s => body.lineTo(s.x*CELL+20,s.y*CELL+20))
  ctx.lineJoin = ctx.lineCap = 'round'
  for (const [width,offset,color] of [[36,2,'#071e0c'],[31,2,'#ffd53d'],[28,-1,'#419309'],[21,-4,'#a4ed09'],[8,-10,'#daff49']]) {
    ctx.save()
    ctx.translate(0,offset)
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke(body)
    ctx.restore()
  }
  for(const s of snake.slice(1)) {
    const x=s.x*CELL+20,y=s.y*CELL+20
    ctx.fillStyle='#32810a'
    ctx.fillRect(x-7,y-6,14,9)
    ctx.fillRect(x-4,y-10,8,16)
    ctx.fillStyle='#f7ffae'
    ctx.fillRect(x-11,y-13,6,4)
  }
  drawHead()
}

$('#start').onclick = startGame
$('#pause').onclick = () => stop('Paus',true)
$('#again').onclick = () => state==='paused' ? resume() : startGame()
function turn(x,y) {
  if(state!=='playing' || turns.length>=2) return
  const previous = turns.at(-1) || direction
  if(previous.x*x+previous.y*y===0) turns.push({x,y})
}
const arrows = {ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0]}
document.addEventListener('keydown', e => {
  if(e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
  if(Object.hasOwn(arrows,e.key)) {
    e.preventDefault()
    turn(...arrows[e.key])
  } else if(e.key.toLowerCase()==='p') {
    if(state==='playing') stop('Paus',true)
    else if(state==='paused') resume()
  } else if(e.key==='Enter' && state==='intro' && e.target===document.body) startGame()
})
let touch
canvas.onpointerdown = e => {
  canvas.setPointerCapture(e.pointerId)
  touch = e
}
canvas.onpointermove = e => {
  if(!touch || touch.pointerId!==e.pointerId) return
  const dx=e.clientX-touch.clientX, dy=e.clientY-touch.clientY
  if(Math.max(Math.abs(dx),Math.abs(dy))<14) return
  if(Math.abs(dx)>Math.abs(dy)) turn(Math.sign(dx),0)
  else turn(0,Math.sign(dy))
  touch=e
}
canvas.onlostpointercapture = () => touch=null
document.onvisibilitychange = () => {
  if(document.hidden && state==='playing') stop('Paus',true)
}
function loop(now) {
  if(state==='playing' && now-lastMove>=MOVE_DELAY) {
    lastMove=now
    update()
  }
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
