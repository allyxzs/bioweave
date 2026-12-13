"""Draw illustrative BioWeave README previews and a 15-second evolution tour.
The artwork is a project mockup, not a screenshot of an executed browser session.
Requires Pillow: python -m pip install Pillow
"""
from pathlib import Path
import math, random
from PIL import Image, ImageDraw, ImageFont

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'docs'/'previews';OUT.mkdir(parents=True,exist_ok=True)
W,H=1440,940
C={'paper':'#ece9df','sheet':'#f7f5ee','ink':'#28352d','muted':'#7c8279','line':'#d5d2c7','moss':'#495c43','leaf':'#71875d','rust':'#a75e46','clay':'#f1e4d8','sage':'#dfe4d7','gold':'#b68c4a','field':'#dce2d1'}
try:
  base='/usr/share/fonts/truetype/dejavu/'
  sans=ImageFont.truetype(base+'DejaVuSans.ttf',14)
  small=ImageFont.truetype(base+'DejaVuSans.ttf',11)
  tiny=ImageFont.truetype(base+'DejaVuSansMono.ttf',9)
  micro=ImageFont.truetype(base+'DejaVuSansMono.ttf',7)
  mono=ImageFont.truetype(base+'DejaVuSansMono.ttf',10)
  serif=ImageFont.truetype(base+'DejaVuSerif.ttf',48)
  italic=ImageFont.truetype(base+'DejaVuSerif-Italic.ttf',48)
  serif_small=ImageFont.truetype(base+'DejaVuSerif.ttf',25)
  note=ImageFont.truetype(base+'DejaVuSerif-Italic.ttf',19)
except OSError:
  sans=small=tiny=micro=mono=serif=italic=serif_small=note=ImageFont.load_default()

def roundbox(d,box,r,fill,outline=None,width=1): d.rounded_rectangle(box,radius=r,fill=fill,outline=outline,width=width)
def text(d,xy,s,font=small,fill=None):d.text(xy,s,font=font,fill=fill or C['ink'])
def create(kind='main',frame=0):
  im=Image.new('RGB',(W,H),C['paper']);d=ImageDraw.Draw(im)
  # masthead
  d.rectangle((0,0,W,64),fill='#f1efe7');d.line((0,63,W,63),fill=C['line'])
  d.ellipse((28,17,60,49),fill='#e5e7d9',outline=C['moss'],width=2);text(d,(34,27),'B·W',micro,C['rust'])
  text(d,(70,19),'bio',ImageFont.truetype(base+'DejaVuSans-Bold.ttf',20),C['ink']);text(d,(105,19),'weave',ImageFont.truetype(base+'DejaVuSans.ttf',20),C['muted'])
  d.ellipse((979,28,987,36),fill=C['leaf']);text(d,(996,27),'OBSERVANDO O CAMPO',micro,C['muted']);d.line((1160,25,1160,39),fill=C['line']);text(d,(1180,27),'ENSAIO BW—01',micro,C['muted']);text(d,(1332,27),'↻',sans,C['moss'])
  # rail
  d.line((205,64,205,H),fill=C['line']);text(d,(30,95),'ÁREA DE TRABALHO',micro,C['muted']);text(d,(157,95),'01 / 03',micro,'#a2a298')
  roundbox(d,(20,119,187,160),0,'#e2e1d6');d.rectangle((20,119,23,160),fill=C['moss']);text(d,(36,134),'◉   Ecossistema',small,C['ink']);text(d,(160,136),'01',micro,'#a0a39b')
  text(d,(36,177),'⌘   Linhagens',small,C['muted']);text(d,(36,218),'⟷   Arena',small,C['muted']);d.line((25,252,185,252),fill=C['line']);text(d,(30,272),'POPULAÇÃO ATUAL',micro,C['muted'])
  pop=[42,46,51,55,61,58][frame%6];text(d,(30,290),str(pop),ImageFont.truetype(base+'DejaVuSerif.ttf',38),C['moss']);text(d,(77,312),'organismos',micro,C['muted'])
  # population stacked bar
  x=30
  for wid,col in [(65,C['leaf']),(27,C['rust']),(14,C['gold']),(20,'#9aa38c')]:d.rectangle((x,333,x+wid,338),fill=col);x+=wid+2
  # Carefully wrapped note inside the card
  roundbox(d,(20,588,187,810),0,'#e3e1d6')
  text(d,(32,607),'CADERNO 08',micro,C['rust'])
  for j,line in enumerate(['Um cérebro','pequeno','também','aprende a','contornar','o mundo.']):text(d,(32,640+j*23),line,note,C['ink'])
  text(d,(32,787),'— observação de bancada',micro,C['muted'])
  d.line((24,850,185,850),fill=C['line']);d.ellipse((30,871,39,880),fill=C['leaf']);text(d,(48,868),'SIMULAÇÃO LOCAL',micro,C['muted']);text(d,(48,882),'SEM CONEXÃO EXTERNA',micro,C['moss'])
  # main content starts at 232
  if kind=='main':
    text(d,(236,91),'ESTAÇÃO DE PESQUISA   ·   CAMPO 01',micro,C['rust'])
    text(d,(232,120),'Vida em',serif,C['ink']);text(d,(232,165),'estado de mudança.',italic,C['moss'])
    text(d,(235,222),'Criaturas com um genoma, um cérebro simples e escolhas próprias. O resto é ambiente.',small,C['muted'])
    d.ellipse((958,117,1005,164),outline='#c9c7b9',width=1);text(d,(970,133),'B·W',micro,C['rust']);text(d,(1015,128),'OBSERVAÇÃO',micro,C['muted']);text(d,(1015,146),'DIA 01 · MANHÃ',micro,C['ink'])
    # field panel
    roundbox(d,(232,263,1110,762),0,C['sheet'],C['line'])
    d.line((233,305,1109,305),fill='#dedbcf');d.ellipse((249,280,256,287),fill=C['leaf']);text(d,(266,280),'RESERVA DE MUSGO   ·   BIOMA TEMPERADO',micro,C['ink']);text(d,(924,280),f'GERAÇÃO  {frame+1:02d}     {frame*9:02d}:{(frame*17)%60:02d}',micro,C['muted'])
    # Habitat canvas viewport
    field=(234,307,1108,682);d.rectangle(field,fill=C['field'])
    rng=random.Random(401+frame)
    # naturally irregular patches using small overlapping soft ellipses
    for i in range(23):
      x=rng.randint(248,1094);y=rng.randint(318,670);rx=rng.randint(16,65);ry=rng.randint(9,36);col=rng.choice(['#d0dac4','#e5e6d7','#cbd5bf','#d8d8c5','#e6e3d3'])
      d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=col)
    # fine blades and soil flecks
    for i in range(230):
      x=rng.randint(238,1101);y=rng.randint(309,680);d.line((x,y,x+rng.randint(-2,2),y-rng.randint(2,7)),fill=rng.choice(['#a3b394','#b2b99d','#c1b99b']))
    # resource dots
    for i in range(62):
      x=rng.randint(255,1090);y=rng.randint(324,660);r=rng.choice([2,3]);col=C['rust'] if i%4 else C['gold'];d.ellipse((x-r,y-r,x+r,y+r),fill=col);d.line((x,y-r-2,x+2,y-r-4),fill=C['leaf'])
    # organisms in the reserve
    for i in range(pop):
      if frame==0 and i==0:x,y=659,480
      else:x,y=rng.randint(250,1090),rng.randint(323,658)
      s=rng.choice([4,5,6]);col=rng.choice([C['leaf'],C['leaf'],C['rust'],C['gold'],'#768b83'])
      if i%9==0:d.ellipse((x-s-3,y-s-3,x+s+3,y+s+3),outline='#594a36',width=1)
      d.ellipse((x-s*1.25,y-s*.85,x+s*1.25,y+s*.85),fill=col,outline='#39473a',width=1);d.ellipse((x+s*.38,y-s*.34,x+s*.72,y),fill=C['ink'])
      if i==0:
        d.ellipse((x-s-5,y-s-5,x+s+5,y+s+5),outline='#f7f5ee',width=2);d.ellipse((x-s-8,y-s-8,x+s+8,y+s+8),outline=C['moss'],width=1)
    # world coordinates
    text(d,(249,319),'N 48°  ·  SECTOR A',micro,'#6b7863');text(d,(1026,664),'ESTAÇÃO 1 / 4',micro,'#6b7863')
    roundbox(d,(246,640,704,671),0,'#f7f5ee');d.ellipse((258,652,265,659),fill=C['rust']);text(d,(271,651),'FRUTO',micro,C['moss']);d.ellipse((329,651,337,659),fill=C['leaf']);text(d,(343,651),'PASTADOR',micro,C['moss']);d.ellipse((421,651,430,660),outline='#594a36',width=2);text(d,(436,651),'CAÇADOR',micro,C['moss']);text(d,(540,651),'CLIQUE EM UM ORGANISMO ↗',micro,C['muted'])
    # controls strip
    d.line((233,683,1109,683),fill=C['line']);roundbox(d,(248,697,278,727),0,'#edf0e6','#ccd0c2');text(d,(258,706),'Ⅱ',small,C['moss']);roundbox(d,(285,697,315,727),0,'#edf0e6','#ccd0c2');text(d,(295,706),'|›',small,C['moss']);text(d,(331,707),'RITMO',micro,C['muted']);text(d,(378,707),'1×     2×     4×',micro,C['rust']);text(d,(507,707),f'SEMENTES  {max(12,64-frame*3)}',micro,C['muted']);text(d,(620,707),'FRUTO/INDIV  54%',micro,C['muted']);roundbox(d,(808,696,1000,729),0,'#eef0e7','#cdd2c2');text(d,(822,708),'EXPORTAR MELHOR DNA  ↓',micro,C['moss']);roundbox(d,(1008,696,1093,729),0,'#eef0e7','#cdd2c2');text(d,(1020,708),'IMPORTAR ↑',micro,C['moss'])
    # metric cards
    metric_y=776
    cards=[(232,414,'GERAÇÕES ATIVAS',f'{frame+1:02d}','da primeira ninhada'),(424,614,'POPULAÇÃO',str(pop),'equilíbrio em observação'),(624,827,'MAIOR LONGEVIDADE',f'{17+frame*4} s','registro desta sessão')]
    for x1,x2,label,val,foot in cards:
      roundbox(d,(x1,metric_y,x2,872),0,'#f0eee6',C['line']);text(d,(x1+12,metric_y+13),label,micro,C['muted']);text(d,(x1+12,metric_y+36),val,serif_small,C['moss']);text(d,(x1+12,metric_y+73),foot,micro,'#9a9b92')
    roundbox(d,(837,metric_y,1110,872),0,'#f0eee6',C['line']);text(d,(850,metric_y+13),'PULSO POPULACIONAL',micro,C['muted']);text(d,(850,metric_y+38),f'+{frame*7}',serif_small,C['rust'])
    # sparkline
    pts=[]
    for i,v in enumerate([27,32,29,34,36,33,41,39,44,49,46,52][:frame+7]):pts.append((950+i*12,850-v*.45))
    if len(pts)>1:d.line(pts,fill=C['leaf'],width=2)
    # Specimen inspector occupying the dedicated right column
    d.line((1128,80,1128,916),fill=C['line']);text(d,(1150,98),'LUPA DE CAMPO',micro,C['rust']);text(d,(1150,123),'Amberling',serif_small,C['ink']);text(d,(1150,157),'INDIVÍDUO #028 · GERAÇÃO 03',micro,C['muted']);text(d,(1150,177),'24 s no campo · 2 descendentes',micro,C['muted'])
    roundbox(d,(1147,207,1414,345),0,'#e2e5d9','#d3d8c8');d.ellipse((1243,239,1317,313),fill=C['rust'],outline='#39473a');d.ellipse((1282,256,1290,264),fill=C['ink']);d.arc((1260,226,1302,326),210,345,fill='#f7f5ee',width=2);text(d,(1160,323),'BW-G03 · DNA ESTÁVEL',micro,C['moss'])
    text(d,(1150,375),'TRAÇOS HERDADOS',micro,C['ink']);text(d,(1350,375),'FENÓTIPO',micro,C['muted']);d.line((1148,391,1412,391),fill=C['line'])
    traits=[('VISÃO',74,C['leaf'],'142'),('VELOCIDADE',61,C['leaf'],'1.7'),('EFICIÊNCIA',72,C['leaf'],'110%'),('AGRESSIVIDADE',28,C['rust'],'28%'),('LONGEVIDADE',56,C['leaf'],'140%')]
    for i,(label,pct,col,val) in enumerate(traits):
      y=411+i*27;text(d,(1150,y),label,micro,C['muted']);d.rectangle((1244,y+4,1378,y+9),fill='#dddcd0');d.rectangle((1244,y+4,1244+int(1.34*pct),y+9),fill=col);text(d,(1386,y),val,micro,C['moss'])
    text(d,(1150,565),'REDE NEURAL',micro,C['ink']);text(d,(1351,565),'6 → 8 → 4',micro,C['muted']);d.line((1148,581,1412,581),fill=C['line'])
    # tiny brain nodes and weighted connections
    bx=[1163,1265,1394];by=[[600,616,632,648,664,680],[595,607,619,631,643,655,667,679],[604,628,652,676]]
    for j in range(6):
      for k in range(8):d.line((bx[0]+4,by[0][j],bx[1]-4,by[1][k]),fill='#c2c6b8',width=1)
    for j in range(8):
      for k in range(4):d.line((bx[1]+4,by[1][j],bx[2]-4,by[2][k]),fill='#c2c6b8',width=1)
    for x,nodes,col in [(bx[0],by[0],C['leaf']),(bx[1],by[1],C['gold']),(bx[2],by[2],C['rust'])]:
      for y in nodes:d.ellipse((x-4,y-4,x+4,y+4),fill=col,outline=C['sheet'])
    text(d,(1150,710),'ENTRADAS SENSORIAIS',micro,C['muted']);text(d,(1362,710),'AÇÕES',micro,C['muted']);d.line((1148,830,1412,830),fill=C['line']);text(d,(1150,849),'GENOMA É UM ARQUIVO, NÃO UMA CAIXA-PRETA.',micro,C['muted']);text(d,(1150,875),'SALVAR ESTA CRIATURA  ↗',micro,C['moss'])
  elif kind=='lineage':
    text(d,(232,101),'CADERNO DE LINHAGENS · REGISTROS DESTA SESSÃO',micro,C['rust']);text(d,(232,136),'Quem deixou',serif,C['ink']);text(d,(232,181),'descendentes?',italic,C['moss']);text(d,(235,236),'As populações mais persistentes ficam registradas aqui.',small,C['muted'])
    for i in range(3):
      x=232+i*293;y=300;roundbox(d,(x,y,x+274,y+250),0,C['sheet'],C['line']);text(d,(x+17,y+16),f'REGISTRO 0{i+1}',micro,C['muted']);text(d,(x+205,y+16),f'G{frame+i+3:02d}',micro,C['rust']);d.ellipse((x+17,y+55,x+67,y+105),fill=['#dfe4d7','#f1e4d8','#e9e3d3'][i],outline='#cdd1c3');text(d,(x+33,y+71),'✳',sans,[C['leaf'],C['rust'],C['gold']][i]);text(d,(x+17,y+122),['Mossback','Amberling','Fernrunner'][i],serif_small,C['ink']);text(d,(x+17,y+158),f'ÍNDICE DE ADAPTAÇÃO  {72-i*8}',micro,C['muted']);text(d,(x+17,y+177),f'{4-i} descendentes · genoma v1',micro,C['muted']);roundbox(d,(x+17,y+205,x+145,y+234),0,'#eef0e7',C['line']);text(d,(x+29,y+214),'EXPORTAR DNA ↓',micro,C['moss'])
  else:
    text(d,(232,101),'ARENA DE COMPARAÇÃO · EXPERIMENTO LOCAL',micro,C['rust']);text(d,(232,136),'Dois genomas.',serif,C['ink']);text(d,(232,181),'Um mesmo terreno.',italic,C['moss']);text(d,(235,236),'Mesmo campo, mesmo alimento, uma comparação de adaptação.',small,C['muted'])
    roundbox(d,(232,300,1110,638),0,C['sheet'],C['line'])
    for i,x in enumerate([272,704]):
      text(d,(x,326),'LINHAGEM DA RESERVA' if i==0 else 'GENOMA IMPORTADO',micro,C['rust'] if i else C['moss']);d.ellipse((x+95,366,x+195,466),fill='#e2e5d9' if i==0 else '#eee3d9',outline='#ccd2c2');text(d,(x+132,396),'✳',ImageFont.truetype(base+'DejaVuSans.ttf',27),C['leaf'] if i==0 else C['rust']);text(d,(x+71,493),'Mossback · melhor atual' if i==0 else 'Amberling · arquivo v1',serif_small,C['ink']);text(d,(x+56,532),'4 descendentes · G08' if i==0 else 'visão 143 · mutação preservada',micro,C['muted'])
    text(d,(638,411),'VS',italic,C['rust']);roundbox(d,(457,679,885,723),0,C['moss']);text(d,(541,695),'RODAR COMPARAÇÃO LOCAL ↗',micro,'#fff')
  return im

frames=[create('main',i) for i in range(6)]
frames[0].save(OUT/'bioweave-lab-v2.png',optimize=True)
create('lineage',3).save(OUT/'bioweave-lineages-v2.png',optimize=True)
create('arena',4).save(OUT/'bioweave-arena-v2.png',optimize=True)
frames[0].save(OUT/'bioweave-evolution-v2.gif',save_all=True,append_images=frames[1:],duration=[2500]*6,loop=0,optimize=True,disposal=2)
print('Created corrected illustrative screens and a 15-second evolution GIF.')
