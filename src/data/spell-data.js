/**
 * Written by scripts/build-spell.mjs — do not edit. Read through src/lib/spell.js.
 * PIECES: letters, sound, wrong spellings. WORDS: hard and stressed chunk, chunks. PLACES: in the recording, 5 ms a unit.
 * HEADS and WHYS: the reason lines. VARIANTS: other accepted spellings.
 */
export const DIGITS = "!#%&()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_abcdefghijklmnopqrstuvwxyz{|}~"
export const PIECES = `i ɪ e,ee
ly li ley,li,le
er ər or,re,ar
a æ e,u
p p b,ph
n n m,ng
d d t,b
t t te,d,th
l l r,n
in ɪn en,im,een
a ə o,e,u
tion ʃən tien,toin,sion
tion ʃən tien,toin,sion,ssion
e e ea,a,i
m m n,b,w
s s th,z
t t d,th
i aɪ ai,ie
re rɪ ri,ra,le
i ə a,o,e,u
st st sd,sth
a eɪ ai,e,ei
b b d,p
y i e,i
f f ph,v,th
w w wh,v,u
ment mənt mant,mont,mend
ty ti te,thy,dy
de dɪ di,te,be
h h wh,f,gh
sh ʃ ch,s
al əl le,la,el
c k k,g,ch
ex ɪks ix,ecs
o oʊ oa,ow,ou,aw
r r wr,l,w
nd nd nt,md,nb
con kən cen,can,cin
ll l l,r,n
o ɑː a,u
u ʌ o,ou,a
ble bəl bal,bel,bil
ch tʃ sh,c,h
con kɑːn can,com,cong
e ɪ i,ee
k k ch,g
th θ s,t
g ɡ gu,k
a ə o,i,e,u
ee iː ea,e,ie,i
tive tɪv tif,teve,tiv
dis dɪs des,dees,tis
i ɪ y,e,ee
ar ɑːr ra,er
ou aʊ uo,ow,ao
pro prə pra,pri,pre
ss s ce,s,se,c
te t t,de
tr tr dr,thr,tl
ai eɪ a,ia,e,ei
br br bl,dr,pr
com kəm cam,con,cob
nt nt nd,nth,mt
ry ri re,ly,ri
be bɪ bi,de,pe
ea iː ae,ee,e,ie
gr ɡr gl,kr
im ɪm em,in,eem
ng ŋ n,g
oo uː u,ou,o,ui
un ʌn on,an,um
a eɪ ai,ay,e,ei
ck k k,c,g,ch
e ə a,o,i,u
ev ev av,ef,eb
ke k k,ce,ge
le l l,re,ne
ne n n,me
str str stl,sdr,sthr
de d d,te,be
er ər or,re,ar,ure
o oʊ ou,aw
pr pr br,pl,phr
ter tər tor,tar,ture
ap əp a,op,up
ca keɪ cai,ga
ce s se,c,ze
ic ɪk ick,ik,ec
ssion ʃən tion,ssoin,ssien,sion
ter tər tor,tar,ture,der
u juː yu,ew
u jə yu,o,eu
ac æk ak,ec,ag
at ət a,ot,et,ut
cl kl kl,cr,gl
com kɑːm cam,con,cob
en en an,in,em
ex ɪɡz ix,ecs
or ɔːr ro,our,oar,ar
per pər pre,por,par
po pə pa,pi,pe
ta teɪ tai,da,tei
th ð d,z
ad əd od,ed,ud
age ɪdʒ ige,ege,idge,ag
cal kəl cle,cla,cel
ch tʃ tch,sh
cr kr cl,gr
di dɪ de,ti,dee
dr dr tr,br,dl
ea iː ae,e,ie,i
for fɔːr four,fro,foar
g ɡ gg,k
ld ld lt,rd,nd
oa oʊ o,ao,ow,ou
pl pl bl,pr,phl
re rɪ ri,le,we
sk sk sch,sg
sp sp sph,sb
ten ten tean,tan,tin
ter tər tor,tar,tur
to tə ta,ti,te,tu
tor tər ter,tro,tar,ture
a eɪ e,ei
a æ au,e,u
ac ək oc,ec,uc
al ɔːl ol,aul,ar
ate eɪt at,ade,athe
com kəm co,cam,gom
cy si sy,ce,thy
e e a,i
fi fɪ fe,fee
fl fl fr,vl,thl
igh aɪ i,ie,ai,gih
j dʒ ch,g
me m m,ne,be
mo moʊ moa,mou,mow
ni nɪ ne,mi,nee
nk ŋk nc,ngk,ng
o ə a,e,u
ow oʊ wo,o,ou,aw
se z s,z
ti tə ta,te,to,tu
ti tɪ te,di,tee
ture tʃər ter,tuer,cher,tur
y j i,j
a ɔː o,au,u
ay eɪ ya,a,e,ei
bl bl br,pl,dl
der dər dor,dar,dure
ea e e,ae,a,i
ence əns ance,ense,once,enc
fr fr phr,fl,thr
gen dʒen gean,gan,gem
i aɪ igh,ai,ie
it ɪt ite,et,at,id
lec lek leac,lek,lac
nal nəl nel,nil,mal
pe p p,be,phe
ri ri ry,re,li
se z s,ze
sion ʒən tion,ssion,sien,son
sl sl sr,sn
u ju yu,eu
ai eɪ ia,e,ei
al əl a,el,il
al əl le,la,el,il
ar ɑːr er,a,r
as əs a,es,us
bil bɪl bel,bir,beel
ex eks ax,ecs,ix
ft ft fd,vt,fth
is ɪs es,as,ees
men men mean,man,min
mu mjuː myu,mew
na neɪ nai,nei,ne
nce ns nc,ne
ni nə na,ne,no,nu
o ʌ u,ou,a
or ɔːr our,oar,ar
ous əs as,uos,us,ouce
pen pen pean,pan,peng
per pɜːr pre,pur,pir
port pɔːrt prot,part,pourt,pord
re riː rea,ree,rie
ship ʃɪp shep,shap,chip
u u o,w
vi vaɪ vai,bi,vie
an en en,in,am,ang
are er aer,ear,rae,ere
au ɔː o,ua,u,aw
cal kəl cle,cla,cel,kel
ck k k,g,ch
cov kʌv cuv,couv,cof
di də da,de,do
dif dɪf di,def,tif
e iː ea,i,ei
em ɪm im,en,eb
en ɪn em,eng
er ər or,re,ar,ur
form fɔːrm from,farm,forn,vorm
lar lər ler,lor,rar,nar
late leɪt lat,lait,lade,rate
ma mə mo,mi,me
man mæn men,mang,mun
ness nəs nous,nus,nece
o ə a,i,e,u
oi ɔɪ io,oy,oe
out aʊt uot,aot,oud
ple pəl pal,pel,pil,ble
pose poʊz pos,poze,poas,pows
re rɪ ri,ra,le,we
se sɪ ce,ze
si sə ci,sa,se,so
si zɪ se,zi,see
sm sm sn,sb
sub sʌb sob,soub,sab
sw sw swh,sv,su
tal təl tle,tla,tel
tch tʃ ch,sh
tic tɪk tick,tik,tec
tle təl tal,tel,til
v v b,f
ve v v,b,f
ve v v,be,fe
ven ven vean,fen,vin
ver vər vor,var,vur
ver vɜːr vir,vur,vor
vi vɪ ve,fi,bi
w w v,u
y aɪ igh,i,ie,ai
an æn aun,am,en
ar ɑːr ra,ear,er
ar ər er,or,a
b b p,v
cal kəl ca,cel,kel,cil
di di de,dy,ti
el əl al,le,il,ile
en ən on,an,in
ent ənt ant,ont,end
f f v,th
fac fæk fak,fec,vac
ful fəl full,fol,fil
ge dʒ g,de
ing ɪŋ eng,ang,in
ir ɜːr ri,er,ur,or
ist ɪst est,iste,ast
li lɪ le,la,lee
mat mæt mad,met,nat
nch ntʃ nsh,mch,ngch
o ɔː a,au,u,ou
ob ɑːb ab,od,op
on ən en,an,in,no
oo ʊ u,o
op ɑːp hop,ap,oph
part pɑːrt prat,peart,bart
po poʊ pou,paw,pho
pre pre prea,ple,pra
pre prɪ pri,per,pra
ra reɪ rai,la,rei,re
rec rek reac,rek,ric
ri rə ra,ro,re
sc sk sk,sch,sg
se sə sa,so,si,ce
sec sek cec,seck,sek
si sə sa,su,so
side saɪd sid,cide,said,site
sion ʃən tion,soin,sien,sian
sis sɪs sice,siss,ses
so sə sa,si,se,su
son sən sen,san,sin
struc strʌk stroc,strouc,struk
sup səp su,sap,sop,sip
ter tɜːr tir,tur,der
ther ðər thor,thar,thure
tial ʃəl cial,tila,tile,shal
ur ɜːr er,ru,ir,or
ab æb ad,eb,ap
ad æd at,ed,ab
al æl ar,el,an
am æm an,em,ab
an æŋ ang,en,un
ap əp a,op,up,ep
ate ət at,et,ete,ote
ba beɪ bai,be,bei,pa
ber bər bor,bar,bure,per
bly bli bley,bli,ble
cate keɪt cat,cade,cait
ce s s,ss,c
cen sen sen,cean,can,cin
cial ʃəl tial,cila,cile,ciel
com kʌm coum,cam,con
come kʌm com,cume,comb,con
con kən cen,can,cin,gon
cor kɔːr cro,cour,coar
de dɪ di,te,be,da
dem dem deam,den,deb
den den dean,dan,ten
dent dənt dant,dont,dend
der dər dor,dar,dur
ea iː ae,e,i
ee iː e,ie,i,ei
ee iː ea,e,i
ef ɪf e,if
em em am,im,en
er ɜːr re,ur,ir,or
ern ərn ren,orn,urn
ery ri ry,eri,ere,ly
et ɪt it,ite,ete
fe f f,phe,ve
fy faɪ fi,fie,thy
his hɪs hes,has,hees
k k c,g
l l r,w
la leɪ al,lai,ra
la leɪ lai,lay,le
li laɪ lai,ri,lie
line laɪn lin,lime,lien,linge
lit lɪt let,lid,leet
lu luː loo,ul,lou
m m b,w
main meɪn mian,man,maing,men
mem mem meam,mam,men
ment mənt mant,mont,mend,menth
min mɪn men,meen,mim
mit mɪt mite,met,mid
mod mɑːd mad,mot,mob
mp mp mb,mph,np
ner nər nor,nar,nure
no noʊ noa,kno,nou,mo
nor nɔːr nour,noar,nar
ny ni ney,ne,my
o oʊ ow,ou,aw
oo uː u,ou,ew
ou ʌ u,uo,o,a
ow aʊ ou,wo,ao
pa pə po,pi,pe,pu
per pər pre,por,par,pur
ploy plɔɪ plyo,proy,bloy,ploe
pol pɑːl pal,por,pon
por pɔːr pro,pour,poar
pos pɑːs po,pas,bos,phos
pri praɪ pir,peri,pli
r r l,w
reg reɡ reag,rag,rig
rep rep reph,rap,reb
serve zɜːrv surve,serv,sirve,serb
sig sɪɡ seg,cig,scig
sim sɪm cim,sem,seem
sis sɪs ses,sees
some sʌm sume,sum,som
son zən sen,san,sin
sus səs sous,sis,sas,ses
tance təns tence,tense,tonce,tanc
tant tənt tent,tont,tand,tanth
thr θr tr,sr,thl
tom təm tam,tim,tem,tum
tra treɪ tar,trai,trei
trans træns trens,truns,tlans
ture tʃər cher,tur,ter,tuer
ture tʃər ter,tuer,tur,true
u ʌ o,a
val væl van,bal,var
wh w v,u
wh w w,v,u
where wer wheer,whare,were
x ks cs,ks
ac ək a,oc,ec,uc
act ækt ect,uct
air er ari,ear,iar,ere
air er ari,iar,ear,ir
al əl a,el,il,ol
an ən en,on,in
ance əns ence,anse,ense,once
aw ɔː wa,o,u
bod bɑːd bad,bot,dod
cate keɪt cat,cade,gate,cait
cent sənt cant,sent,cont,cend
cept sept sept,ceapt,capt,cepth
cer sɜːr cre,ser,cur,cir
cess ses ces,sess,ceass
ci sə ca,ce,co
cial ʃəl tial,shal,cile,ciel
cient ʃənt ciant,ceint,tient,shent
cle kəl cal,cel,kel
clude kluːd clood,clud,clode,clute
col kəl co,cal,cul,gol
cre kri cri,cer,cry,cle
crit krɪt cret,cirt,clit
ct kt kt,cd,gt
cul kʌl clu,col,cal
cur kɜːr cru,cu,gur
d d dd,t
da deɪ dai,de,dei
day deɪ dya,dey,da
def def deph,dev,deaf
dge dʒ ge,g,dg,ch
di də da,du,do,de
dis dɪs diss,des,dith
duc dʌk doc,duk,douc
duce duːs duse,dooc,duc,doce
e iː ea,ee,i,ie
e ə a,o,u,ou
e ɪ i,a,ee
ea iː ae,ie,i
ear er era,air,aer,ere
ear ɜːr era,aer,ar
ear ɪr era,aer,ir
ear ɪr era,eer,ere,aer
en ɪn in,e,n
er ər or,ar,ure
es ɪs is,as
et ət ate,at,ot,ut
fa feɪ fai,fei,pha
fec fek feac,fek,fac
for fər fer,fro,far,fur
fort fərt frot,fert,furt,fart
fre friː frea,free,frie,fri
fu fjuː fyu,few,vu
fur fɜːr fru,fer,fir,fear
ger dʒər gor,gar,gure
gion dʒən gien,goin,gian,jon
gl ɡl gr,kl
gle ɡəl gal,gel,gil
gu ɡ g,k
i i e,y
i ə e,u,o
id ɪd ed,ad,it,eed
ie aɪ ei,y,igh,i
im ɪm i,em,eem
in ɪn i,en,een
ine ɪn in,en,ien
ire aɪər ier,rie,iar,ior
ize aɪz yze,iz,yz,aiz
jour dʒɜːr jur,juor,joru,jer
lent lənt lant,lend,rent
lf lf lth,lv,rf
like laɪk lice,lik,lige,lique
lim lɪm lem,lam,lin
lish lɪʃ lesh,lash,lich
lo loʊ loa,lou,low,ro
low loʊ lo,lou,law
lt lt ld,rt,lth
ly li ley,li,le,ry
mag mædʒ maj,mach,madg,meg
man mən mon,men,min,nan
mate mət mat,mit,met,mite
mi mɪ me,ma,ni
my mi me,ny,by
n n ne,ng
nent nənt nant,nont,nend,nenth
nge ndʒ g,neg
nif nɪf nef,niv,nith
o ɔː a,au,u
o ɔː a,oa,u,aw
o ɔː au,u,aw
of ɔːf o,af,auf,uf
oi ɔɪ io,oe
ond ənd end,and,ont,nod
one wʌn on,ong,om
or ɜːr er,ro,ir,ur
ore ɔːr our,oer,oar,roe
oth ʌð uth,ath,od,oz
ou uː oo,uo,u,o
our ɔːr or,oru,oar,uor
ous əs uos,us,ess,as
ow aʊ wo,ao
ow oʊ wo,ou,aw
oy ɔɪ yo,oe
pa peɪ pai,pay,pha
pan pæn pen,pang,pam
par pɑːr pra,pear,per
pect pekt pact,phect,pict,bect
po pə pa,pu,pi,bo
point pɔɪnt piont,poynt,poind,poent
pre priː prea,per,pree,prie
pre prɪ pri,per,pra,ple
pres prez preas,ples,pras
press pres prece,pres,prese,preass
prob prɑːb prab,plob,prod
prop prɑːp prap,plop,proph
prove pruːv proov,pruv,pruve,prouv
pub pʌb pob,poub,pab
qu kw q,u
quent kwənt quant,qeunt,quend
qui kwaɪ qiu,quai,quie
quire kwaɪər quier,qiure,quiar,quior
re ri ri,ry,le,we
rea riː rae,ree,re,rie
rel rel real,ral,rer
ror rər rer,rar
ry ri re,ri
ry ri re,rie
se s ce,s,ss,c
se s s,ze
se siː sea,see,ce
self self celf,sealf,salf
sid sɪd cid,sit,thid
sign zaɪn sin,sing,sim,zign
sive sɪv sif,seve,cive,siv
sive sɪv sif,seve,siv
so soʊ soa,sou,sow
some sʌm sume,sum,som,soume
spe spe spea,spa,spi
spon spɑːn span,spong,spom
sti stɪ ste,sta,stee
stu stuː stoo,stou,sto,stui
su ʒu siu,so,tiu
sum sʌm su,som,soum,sam
sur sər ser,sor,sar
ta tə te,tha
tain teɪn tian,tan,tane
tal təl tle,tla,tel,til
tar ter tra,ter,dar
tel tel teal,tal,ter
tem tem team,tam,tim
tend tend teand,dend,tand
ter ter te,der,ther
thing θɪŋ theng,thang,thin
ti taɪ tai,tie,di,thi
tic tɪs tis,tec,dic
tion ʃən sion,ssion,tien
tire taɪər tier,trie,tiar,tior
tive tɪv tif,teve,tiv,dive
to tɔː tho,tu,do
trib trɪb terib,tlib,trid
tu tuː too,tou,to,tui
tu tʃu tiu,shu,to
tw tw twh,dw,tv
u uː oo,o,ou,ui
u ə a,o,i
u ʊ oo,o
un ən an,on,in,en
ute juːt ut,ude,uthe,yut
va veɪ vai,ba,fa,ve
vent vent veant,vant,vend
ver vər vor,var,vure
ves ves veas,fes,vis
vi vi vy,ve,bi
vis vɪz ves,viz,vees
vol vɑːl val,vor,bol
with wɪð weth,whith,wath,weeth
work wɜːrk wrok,werk,wark,uork
ze z se,z
a ɑː o,u
a ə u,o,i
ac æk a,ec,uc
ad ə a,o,e,u
af æf ef,av,ath
ai eɪ a,ia,ay,e
an ən a,en,on,in
ar er er,ear,ir
ar ər er,ra,or
as əs a,es,us,os
au ɔː o,ua,a,al
ay eɪ ya,a,e
b b d,v
beau bjuː beu,bea,bu,beua
bi baɪ bai,di,bie
bod bəd bad,bed,bid
bor bɔːr bro,bour,bar,por
bor bər ber,bro,bar
bor bər ber,bro,bar,bure
broad brɔːd brad,braod,borad,brod
c k k,g
c s sc,th,z
ca keɪ cai,cay
ca kə co,cu,ga
cam kæm cham,can,cab
can kæn chan,cam,gan
cant kənt cent,cont,cand,gant
cap kæp chap,cab,caph
car kɑːr cra,char,gar
cast kæst caste,gast,cust
cat kæt chat,cad,cut
ceive siːv cieve,seive,ceave,ceeve
cel sel sel,ceal,scel
cen sən can,cin,sen,then
cent sent sent,ceant,cend,thent
cham tʃæm chem,chum,chan
char ker car,cher,chere,chear
chieve tʃiːv cheave,cheive,chiev,cheeve
ci si ce,si,cy,thi
cian ʃən tian,cain,cien,tion
cif sɪf sif,civ,thif
cite saɪt ite,site,cit,cight
ck k c,g,ch
ck k k,c,g
clas klæs cla,cles,cras,clus
cle kəl cal,cel,kel,cil
clear klɪr clera,celar,claer,crear
col kɑːl co,cal,cul
com kɑːm co,cam,gom
coun kaʊn cown,con,cuon
coun kaʊn cuon,cown,caon
crease kriːs creace,cerase,creas,creass
cri kraɪ cir,cli,crai,crie
cu kjʊ chu,gu,co
cus kʌs cos,cous,cas
dd d t,b
de diː te,di,be
den dən don,dan,din
dence dəns dance,dense,denc,dens
dent dənt dant,dont,dend,tent
der dər dor,dar,dure,ter
di daɪ dai,ti,die
di dɪ de,dee
dis dɪz des,diz,dees
doc dɑːk dok,dac,dog
dy di de,by,ty
e i i,y
e iː ea,i
ea eɪ a,ae,ai,ay
ea iː ae,e,ey
ea iː ae,ee,e,i
ea iː ae,ee,i
ec ek eck,ek,ech
ed ed ad,et,eb
ed edʒ ej,ad,id
ee iː ea,ie,i
el el al,er,en
en ən on,an,in,ne
en ən on,an,ne
en ɪn in,em,eng
ent ənt ant,end,enth,ont
ere er eer,are,air,ree
ere ɪr eer,ree
ern ərn ren,orn,urn,arn
ery əri eri,rey,ory,ere
es ɪs ex,is
est ɪst ist,ast,este,set
ew uː ue,we,oo,o
f f ph,v
fa fə fe,fo,fi
fair fer fare,fari,fear,fiar
fan fæn phan,fen,fun
fe fe ffe,fea,phe
fect fekt feact,fact,fict
fect fɪkt fict,fact,thect,vect
fense fens fens,fenc,feanse,fanse
fer fər for,fre,far
fer fər for,fre,far,fure
fer fər fr,for,far,fre
fer fɜːr fre,fur,fir,fure
ff f f,gh,ph,th
fi faɪ phi,fai,fie
fi fə fa,fe,fu
fic fɪk fick,fik,fec
firm fɜːrm ferm,frim,furm,form
for fɔːr four,fro,foar,far
fore fɔːr foer,for,four,froe
friend frend freind,frend,firend,freand
ful fəl fu,fal,fol
ful fəl fu,fal,fol,fel
ful fəl full,fol,fal
func fʌŋk fonc,founc,funk
fuse fjuːz fus,fuze,fews,thuse
ga ɡə gi,ge,gu
gal ɡəl gle,gla,gel
ge dʒ g,ch,eg
gen dʒen gean,gan,gin,gem
ger dʒər gor,gar,gur
ger ɡər gor,gar,gure,ker
ges dʒes geas,gas,gis
geth ɡeð geath,gith,gath
gh f f,hg,ff
gh f f,hg,ff,ph
go ɡoʊ goa,gow,gou
go ɡoʊ gow,gough,gou,ko
gov ɡʌv guv,gouv,gav
grad ɡrædʒ graj,glad,gred,grag
gree ɡriː gere,grea,glee
gree ɡriː gere,grea,glee,gri
gy dʒi jy,ge,chy
hap hæp ha,hep,whap
heav hev hev,haev,hav,heab
hold hoʊld hord,hould,whold
hon ɑːn on,an,hom,hong
hood hʊd hud,hould,hod
how haʊ hao,whow
hu hjuː hyu,hew,whu
i ə a,e,u
ie iː ei,e,ea,ee
il ɪl i,el,eel
in ɪn en,im,een,ing
in ɪn im,een,ing
ion jən ien,oin,ian
ir ɜːr ri,ear,or,ar
is əs as,os,es,us
ise ɪs ice,iss,ese,is
ject dʒekt gect,chect,jact,jict
jus dʒʌs jos,jous,jas
just dʒʌst jost,joust,chust
kn n m,ng
kn n n,m,ng
knowl nɑːl knol,nowl,knal,knul
l l ll,n
le liː lea,lee,lie,li
lead liːd laed,leed,led,leat
lect lekt leact,lact,rect
lege lɪdʒ lige,leg,ledge,lage
lence ləns lance,lense,lenc,lens
less les lece,les,lese
light laɪt lite,lit,liet,lait
lis lɪs les,lees,ris
liv lɪv lev,lib,riv
ll l l,r,n,w
ll l r,n
log lɑːdʒ loj,lag,lodg
log lɔːɡ laug,rog,logg,lok
long lɔːŋ laung,longue,lon,rong
lse ls les,le
lth lθ rth,lt,nth
lus ləs lous,las,los,lis
lute luːt loot,lut,lude
ma meɪ mai,mei,me
ma mə mo,mi,mu
mal məl mel,mil,nal,bal
mand mænd mant,mend,mund
mar mɑːr mer,nar,bar
mark mɑːrk march,nark,merk,wark
me m m,n,b
me miː mea,mee,mie
mea me me,mae,ma
med med mead,mad,met
ment ment mant,mend,menth
mi mə ma,mo,me,mu
mil mɪl mel,mir,meel
more mɔːr mor,moer,mour
mote moʊt mot,moat,mode,mout
moth mʌð muth,mod,math,noth
mous məs mas,muos,mis,mus
move muːv moov,muv,muve,mouv
mum məm mam,mem,mom,mume
nal nəl na,nel,nil,nol
nar ner ner,mar,near
nar nær na,mar
nat nætʃ nach,net,nut
nate neɪt nat,neit,nait
nate nət nat,nit,net,nite
ne nə na,no,ni,nu
ner nər nor,nar,nure,mer
net net neat,met,nat
nev nev neav,nef,niv
ngth ŋθ nth,ngs,ngt
nique niːk nice,niqeu,nike,neaqu
no nə ni,na,ne,nu
nounce naʊns nounse,nuonce,nounc
nu nuː noo,no,nou
o oʊ ow,ou,ough,aw
o uː oo,oe,ou,u
o uː oo,u,ou,ui
o wʌ wo,wa
o ʌ u,a
ob əb ab,eb,ub,od
oc ək o,ac,ec,uc
of əf o,af,ef
om əm o,am,um,im
on ɑːn hon,an,un
on ən en,an,no
oo ʌ u,ou,o,a
op ɑːp o,ap,up
or ɔːr oar,ro,ar
or ɔːr our,ar
or ər er,ro,ar
or ər er,ro,ar,re
ore ɔːr or,oer,our,oar
ou uː uo,u
own oʊn on,oun,awn
par pər per,pra,por,pur
pare per paer,pair,prae,pear
pate peɪt pat,pait,pathe
pe pɪ peo,be,phe
pear pɪr paer,pir
pen pən pon,pan,pin,pain
pend pend peand,pand,pent
per per par,pre,pear,ber
pet pet peat,bet,pat
pho foʊ fo,phoa,phou,phow
pi pi pe,py,bi
plain pleɪn plan,plian,plane,palin
ple plə pla,pli,plu,plo
plex pleks plax,blex,plecs,prex
pli plɪ ple,pla,pri
ply plaɪ plie,pligh,pli,bly
pop pɑːp pap,pob,poph
por pər per,pro,par,pur
pos pɑːz pas,bos,poz
pos pəz po,pas,pes
pow paʊ pao,bow,phow
prac præk prak,plac,prec
pre prɪ pri,ple,pra
preg preɡ preag,pleg,prig
prin prɪn pren,plin,preen
pris prɪz pres,plis,priz
pro proʊ por,proa,plo
pro proʊ proa,plo,prow,prou
pro prə pra,por,pri,pre
pur pɜːr per,pru,pir
put pʊt poot,pute,puth,but
pute pjuːt put,peaut,puthe,bute
qual kwɑːl quol,qaul,quan,quar
quent kwənt quant,qeunt,quend,quenth
r r w,wr
range reɪndʒ rang,raing,reing
rap ræp rab,rep,raph
rar rer lar,rear,war
rate reɪt rat,rait,late
rate rət rat,rit,ret,rite
rec rek recc,rek,rech
rect rekt react,rict,lect
ref ref reph,raf,rev
reg redʒ rej,rag,rech,rig
res res reas,ras,ris
res rez reas,ras,rez
rev rev rav,ref,riv
rig rɪdʒ rij,reg,lig
ro roʊ rou,raw,wo,lo
ron rən ro,ren,ran,orn
row roʊ ro,rou,raw
s s ss,se,ce
sage sɪdʒ sige,sege,sidge,sag
sar ser ser,sear,sir
sat sæt sad,set,sath
sci saɪ si,sie,ci,sic
scr skr scl,sgr
search sɜːrtʃ serach,serch,sorch,cearch
self self celf,sealf,selth,salf
selves selvz celves,selvese,selvez,serves
sen sen cen,sean,san
sen zen sean,zen,sin
ser sɜːr sur,cer,sir
set set se,seat,cet,sat
sic sɪk sick,sik,sec
sit sɪtʃ sich,cit,set,scit
sn sn sm,sng
spec spek speac,spek,spac
spond spɑːnd spand,spont,spund
spr spr spl,sbr,sphr
ssue ʃuː sso,sseu,tiue,ssou
sta steɪ stai,stei,ste
stan stæn sten,stun,stam
stance stəns stence,stense,stonce,stanc
stant stənt stent,stont,stand,stanth
ste st set,sete
stead sted sted,staed,stad,steat
suc sək su,soc,sac
suc sək su,soc,sac,sic
sud sʌd su,sod,soud,sad
sume suːm soom,sum,some,som
sur sɜːr ser,sir,sor
sure ʃʊr tiure,suer,sour
sure ʒər ser,suer,ture,sher
sure ʒər zure,sher,ser,suer
tab tæb tub,dab,tad
tach tætʃ tash,tech,tuch
tack tæk tac,tak,teck,tag
tail teɪl tale,tial,taill,atil
tain teɪn tian,tan,tane,taign
tain tən ten,tian,tan
tain tən tian,taien,atin
take teɪk tak,tace,taik,tage
tar tɑːr tra,dar,ter
tate teɪt tat,tait,date,teit
te tɪ et,de
tec tek teac,tek,dec
tect tekt teact,dect,tact
ten ən en,an,on,in
tence təns tance,tense,tonce,tenc
tent tent dent,tant,tend,tenth
ter tər tor,tar,tur,der
ter tɜːr tur,tear,tir,tor
ti ʃi te,shi,ty
tial ʃəl tia,tail,cial,shal
tic tɪk tick,tik,tec,tig
tice tɪs tiss,tece,tis,tise
tin tɪn ten,din,teen
tion tʃən tian,chion,ton,tien
tise taɪz tize,tis,tyze,dise
to tuː tou,tue,too,do
tor tər tro,tar,ture,thor
tour tʊr tur,toru,tuor,tor
tra trə tar,tro,tri,tru
trac træk trak,trec,truc
tract trækt trect,thract,truct,dract
trate treɪt trat,trait,trade
treme triːm tream,treem,trem,triem
tro trə tra,tri,tru
try tri tery,tly,dry
tu tʃu chu,shu,to
tu tʃə ta,ti,te
tur tʃər ter,tru,cher,tor
tur tʃər ter,tru,tor,shur
ture tʃər cher,tur,ter
ty ti te,thy,dy,ti
u ʌ o,ou
u ʌ ou,a
ui uː oo,iu,u,ou
um əm am,em,om
up ʌp op,ap,ub
ur ɜːr ru,ear,ir,or
ure jər uer,rue
va və vo,vi,ve
val vəl vel,vil,bal
var ver ver,vear,vir
ve v b,f
vel vel veal,val,ver
vic vɪk vick,vik,vec
vice vaɪs vic,vise,vithe,bice
vide vaɪd vid,bide,vaid,vite
view vjuː viwe,vu,veiw,vew
vise vaɪz vize,vis,vyze,vais
volve vɑːlv folve,bolve,valve,vorve
ward wɔːrd word,wrad,whard,vard
way weɪ wya,wa,vay
win wɪn wen,whin,ween
won wʌn wun,woun,whon,wan
wr r l,w
xt kst cst,xd,kst,xth
zy zi sy,ze,zi
a eɪ ay,e,ei
a æ e,al
a ɔː au,u
a ɔː o,au,hau,ou
a ɔː o,u
a ə ac,o,e
a ə e,o,u,i
a ə e,u
a ə o,i,e
a ʌ u,o,ou
ac ək a,oc,ec
ach ək ack,ake,ak,ac
ad əd a,od,ed,ud
ad əd od,ed,ud,at
ade eɪd ad,ate,aid,abe
af əf a,of,ef
af əf a,of,ef,uf
af əf a,of,uf,if
ag eɪdʒ aj,aig,ayg,eig
ag æɡ eg,ak,ug
ag əɡ a,eg,ug
ag ɪdʒ ig,eg,aj,adg
ai eɪ ia,ay,e,ei
aigh eɪ a,iagh,ea,agih
air er are,ari,ear,iar
air er ari,ere,iar,ir
al æ a,la,e,u
al æl a,el,ul
al ɑː la,a
al ɔː a,la,o,au
al ɔː a,la,o,ou
al əl el,a,il,ol
al əl el,il,ol
al əl le,la,il
all ɔːl al,oll,ar,an
an en en,ane,in,am
an eɪn ain,ein,en
an æn aun,en,un
an æn en,am,ang
an ən on,en,in,na
an ən on,en,na
ange ɪndʒ ang,nage,anch,aneg
ant ənt ent,ont,nat
ant ənt ent,ont,nat,and
anx æŋkʃ enx,unx
ap æp a,up,ep
ar er ra,ear,ir
ar ɔːr or,ra
ar ɔːr ra,or,oor,our
ar ɔːr ra,our
ar ər er,ra,or,re
are er aer,ear,ir
are er aer,rae,ir,ear
art ɑːrt ard,ert,arth
as æs a,es,us
as æs es,us,sa
as æz ase,az,es
as əs ase,ace,os,ac
as əs es,us,os
at æt a,et,ut
at æt ad,et,ath
ath æθ auth,eth,at
au æ a,ua,e,u
au æ ua,e,u
au ɔː a,ua,o,u
av æv ab,ev,af
aw ɔː o,a,au,u
ay eɪ ya,a,e,eigh
back bæk bac,bak,bag,beck
bad bæd bat,bab,bed
bal bæl bar,bel,ban
ball bɔːl bal,boll,baull,bar
ban bæn ben,dan,bun
ban bən bon,ben,bin,dan
band bənd bend,bond,bant,pand
bar ber bra,ba,dar,par
bar bær ba,barr,bra,par
bare ber baer,bair,brae,bear
base beɪs bace,bas,bathe,bais
bat bæt ba,bet,but
bate beɪt bat,bait,bade,bathe
be b b,de,pe
be bi bi,de
be bi by,bey,bee,de
bed bed bead,bet,bad
bel bəl bal,ble,bil,del
ben ben bean,ban,bin
ber bər bor,bar,bur,per
bi bə ba,bo,be,bu
bi bɪ be,bee,di
bile bəl bal,biel,ble,blie
bine baɪn bin,binge,pine,bain
ble bəl bal,bel,bil,dle
ble bəl bal,bil,dle
ble bəl bal,bil,dle,ple
blood blʌd blud,blod,blad,brood
bol bəl bal,blo,ble
bon bən ben,ban,bin,pon
bor bɑːr bro,bo,por,dor
bot bɑːt bo,bat,but
bot bɑːt bo,bat,but,pot
both bɑːð bath,bod,buth
bound baʊnd buond,bount,baond
bout baʊt buot,boute,boud
bove bʌv buve,bov,bouve,pove
bra breɪ bar,brai,brei
brace breɪs brase,barce,brac,braic
brar brer bar,ber,blar,brear
brate breɪt brat,brait,brade
break brek brek,braek,breac,breack
brief briːf breif,bref,biref,breaf
bril brɪl bri,brel,breel
broth brʌð bruth,borth,brouth,bloth
bt t t,tb,te,th
bt t tb,te,th
bu bjuː beau,du,byu
budg bʌdʒ bug,buj,bodg,boudg
bum bəm bam,bom,bume,bim
bur ber bar,bru,ber,bear
bur bɜːr ber,bru,bir,bor
bus bɪz bis,bes,bys,buz
buse bjuːs bus,buce,buthe,duse
busi bɪz bussi,bisi,bus,besi
but bʌt bu,bot,bout,bat
buy baɪ byu,bi,bai,bie
by baɪ bie,bi,bigh,buy
by bi bey,be,dy
c k k,ch
c s th,z
cal kæl chal,car,gal
cal kəl cel,cla,kel,cil
call kɔːl cal,coll,caull,car
cance kəns cence,cense,canc,canse
cape keɪp cap,caip,cabe,caphe
car kær cra,char,gar
care ker caer,chare,crae
care ker caer,chare,crae,gare
cas kæs chas,cus,gas
cause kɔːz couse,cuase,caus,cose
ce s c,se,s
ce s c,se,th
ce s c,ze
ce siː cea,cee,se
cean ʃən tian,caen,ceen,ceon
ceed siːd cead,ced,seed
ceed siːd cead,ced,seed,cede
ceed siːd eed,seed,cead,ced
cel səl cle,cal,sel,cil
cel səl el,sel,ce,cal
cense səns cance,sense,canse,cens
cep sep ep,sep,ceap,cip
cep sep sep,ceap,cip,cap
cept sept ept,sept,ceapt,cepth
cer ser cre,car,ser,cur
cer sər cor,cre,car
cer sər cre,cor,car,ser
cern sɜːrn cren,sern,curn,cearn
cert sərt cret,sert,cort,cerd
cess ses ces,cese,cece,sess
cess ses ess,cese,ces,cece
ch tʃ c,h
chair tʃer chari,chiar,chear
chal tʃæl cha,chel,shal
cham tʃeɪm chaim,chem,chan,cheim
chan tʃæn cha,chen,chun
change tʃeɪndʒ chang,tange,chaing,cheing
chap tʃæp chab,chep,shap
char kær car,kar,gar
char tʃer cher,chur,chear
chase tʃəs tase,chas,chass,chose
chem kem kem,cem,cheam,cham
chi kɪ ki,cha,gi,chee
chick tʃɪk chic,chik,chich,check
child tʃaɪld chaild,chilt,chield,chird
chine ʃiːn chean,cheen,chen,shine
cho kə co,cha,chi
choco tʃɑːk choc,choca,chok,chock
ci saɪ si,cai,thi
ci sə ca,co,ce,si
ci sə si,i,co,ca
ci sɪ ce,si,thi,cee
ci sɪ si,i,ce
ci sɪ si,se,ce
ci ʃi shi,ce,cy,si
cial ʃəl tial,cail,ciel
cial ʃəl tial,cail,ciel,shal
cial ʃəl tial,shal,cia,ciel
cide saɪd cid,side,cite,thide
cien ʃən cion,cein,shen,cian
cies ʃiːz ceis,shes,ciese,ties
cig sɪɡ sig,ceg,scig
cil səl cle,cli,cal,cel
cil sɪl sil,cel,cir
cine sən con,cien,cen,can
cir sɜːr cri,cer,sir
cir sɜːr cri,cer,sir,cur
cise saɪs cis,sise,cice,cithe
cise saɪs cis,sise,cice,thise
cise saɪz size,sise,cize,cyze
cism sɪzəm sism,cesm,thism,ceesm
cit sɪt cite,cet,sit,cat
cit sɪt sit,cet,scit
cit sɪt sit,cet,scit,ceet
civ sɪv siv,sciv,cif
cize saɪz cyze,size,ciz,cyz
clare kler claer,clear,crare,glare
cle kli cel,cly,cli
cle əl sle,el,le,cel
cli klaɪ clai,cri,clie
clin klɪn clen,clim,crin
cline klaɪn clin,clain,clime,crine
close kloʊs clos,cloce,cloas,clows
cloth kloʊð cloath,clouth,croth,clod
clu kluː cloo,cru,clou,glu
clus klʌs clos,clas,crus
co koʊ cho,cou,go
co kə ca,cu,go
cof kɔːf co,caf,cauf
col kɑːl cal,cor,gol
col kʌl clo,cul,cal
com kɑːm co,cam
come kəm com,came,cume
con kən co,cen,can,cin
cop kɑːp cap,coph,cup
cor kɔːr co,cro,cour,coar
cor kər cro,cer,car,co
cord kɔːrd crod,card,cort
cou kʌ cu,cuo,co,ca
coun kaʊn cuon,cown,caon,coum
coun kʌn cun,con,cuon,can
count kaʊnt cuont,chount,cound,counth
count kaʊnt cuont,cound,counth
cour kɜːr coru,chour,cuor,ocur
cous kʌz cus,cuos,cos
cra kreɪ crai,cla,crei,gra
craft kræft creft,claft,graft
crat kræt cart,crad,cret
crea kriː cera,cree,crae,cre
creas kriːs ceras,crees,craes,cres
cred kred cerd,cread,cled
cret krət crate,cert,crat,crit
crete kriːt cret,creat,creet,clete
crim krɪm cirm,crem,clim
crit krɪt cret,cirt,clit,creet
cross krɔːs croce,crass,crose,cros
cru kruː cur,croo,crou,crui
cruit kruːt croot,curit,crut,criut
cu kju cku,kyu,co
cu kjə co,ca,gu
cu kjə cur,co
cu kʌ co,cou,ca
cue kjuː ceu,cu,gue,uce
cul kəl cal,clu,col,cur
cult kəlt calt,clut,colt,culd
cum kəm cam,com,cun,gum
cur kɜːr ccur,cer,cru
cur kɜːr cru,cor,cour,car
cure kjʊr cuer,chure,crue
cus kəs cous,cas,cess,cuss
cuse kjuːs cus,cuce,cuthe,guse
cuse kjuːz cus,cuze,cues
cuss kʌs cus,coss,cuse,cuce
cy saɪ ci,sy,cie,cai
cy si sy,ce,thy,ci
da deɪ dai,de,dei,ba
da deɪ de,ta,dai,dei
da də de,ta,ba
da də do,di,de,du
dai deɪ dia,de,dei,tai
dam dæm dan,dem,tam
dan deɪn dain,den,dein
dan deɪn dain,den,dein,tan
dance dəns dence,dense,donce,danc
dapt dæpt dept,tapt,dapth
dard dərd derd,drad,durd,dord
dark dɑːrk drak,darch,derk,tark
date deɪt dat,dait,dade,dathe
daugh dɔː duagh,dagh,da,do
day deɪ dya,dey,da,tay
days deɪz dase,dyas,dayse,dais
de dɪ te,be
deal diːl dael,deel,diel,dear
dec dek deac,dek,dech
ded ded dead,dad,det
deed diːd dead,ded,dede,died
deep diːp dep,deap,diep,deeb
den dən dan,din,ten
den dən dan,din,ten,dain
den dən don,dan,din,ben
dence dəns dance,dense,donce,denc
dent dent dant,dend,tent
dent dənt dont,dend,tent
der dər dor,dar,ter
der dər dor,dar,ter,ber
des dez deas,dez,dis,das
dex deks tex,dax,decs,bex
di di de,ti,bi
dict dɪkt dect,tict,deect
dier dʒər dior,dire,diar,deir
dig dɪdʒ dij,deg,dich
din dɪn di,den,deen,tin
dirt dɜːrt drit,dert,durt,deart
dle dəl dal,del,dil
dle dəl dal,dil,tle,ble
do də da,di,de,du
dol dɑːl do,dul,dal,bol
dom dɑːm don,tom,dob
dom dəm dim,dome,dem,dum
dom dəm dim,dome,dum,don
don dən den,dan,din
dopt dɑːpt dapt,topt,dopth
dou dʌ du,duo,do,da
dow doʊ do,dough,dou,tow
doz dʌz dos,duz,douz,daz
dra drɑː dro,dar,dru,dla
dra drə dar,dro,dri
dra drə dar,dro,dri,dru
draw drɔː dro,dlaw,traw
dress dres drece,dres,drese
dri draɪ deri,drie,dli,drai
du duː doo,dou,dui,dew
duc duːs dus,dooc,duth,douc
duct dʌkt doct,douct,dact
dult dʌlt dolt,duld,durt
dur dʊr dru,dour,dor,tur
dure dʒər der,duer,drue,jure
dus dəs dous,dis,das,des
dus dʌs dos,dous,tus
e iː ea,ey,i
e iː ee,i
ea e ae,a,i
ea e ae,ie,a,i
ea iː ae,e,ei,i
ea iː ae,ee,ie,i
ea iːə ae,a,e
eah eə aeh,eha
ear er era,ere,aer,ir
ear ɑːr aer,er,are,era
ear ɜːr era,er,ur,ir
ear ɜːr era,ur,aer,ar
ear ɪr era,eer,aer
ear ɪr era,eer,aer,ir
ear ɪr era,ere,aer,ir
eas iːz aes,es,is
ease iːz eas,aese,eese,ese
east iːst aest,est,ist
ect ekt act,ict
ed edʒ ej,ad,id,ech
edge ɪdʒ ege,eg,idge
edge ɪdʒ ledge,ege,eg
ee iː e,ey
ee iː e,i
ee iː ea,e,ei,ie
ee iː ea,e,ey,i
ee iː ie,i
eer ɪr ere,ear
eer ɪr ere,ear,ir
ef ef e,af,if
ef əf e,af,of,uf
ei iː ea,ie,e,i
eigh aɪ iegh,igh,i,egih
eigh eɪ a,iegh,egih,ay
eigh eɪ iegh,a,egih,e
eign ən ein,iegn,on,eing
eir ɪr ier,ear,eri,ir
el əl al,le,il
else els alse,erse,ense,ilse
em əm am,eme,im,emb
emp emp amp,imp,emb
en ɪn e,n
en ɪn in,ine,ne
end end ent,and,ind
ep ep ap,eph,eb
er er ar,ear,ir
er er e,ar,ear
er ər ar,re,ure
er ər or,ar,ur
er ər or,re,ur
er ɜːr re,ir,ar
ern ərn er,ren,arn,orn
ert ərt ret,ort,urt
es es as,is
es es e,as,is
es əs as,e,os
es əs ess,as,e
es ɪs e,is
ess es es,ese,ece
et ət at,ot,ut,te
et ət it,at,te,ed
et ɪt it,ite,at,ete
eth eθ ath,ith,es
eve iːv eav,ev,efe,eiv
ew juː iew,we,u,ue
ew uː u,we,oo,ou
ex eks exc,ax,ecs
ey eɪ ay,ei,ye,a
ey i y,ie,ye,ee
ey iː ye,e,i,ea
eye aɪ eey,yee,ai,ie
f v ve,v,b
fa fɑː fo,fu,va,pha
face fɪs fece,fice,fas,fass
fail feɪl fial,phail,fair,fain
faith feɪθ fath,fiath,fais,feth
fam fæm pham,fem,fan
fant fənt fent,font,fand,fanth
fare fer faer,fere,frae,fair
farm fɑːrm fram,pharm,farn,ferm
fas fæs fa,fes,fus,vas
fash fæʃ phash,fach,fesh
fast fəst fost,fist,fest
fe fiː fea,fee,phe,fie
fea fiː fae,fee,fe,phea
feat fiːt faet,feet,fet,fiet
fed fed phed,fead,fad
fee fi fy,fe,fey,fie
fel fel fe,phel,feal
fend fend feand,phend,fent
fer fər for,fre,far,fur
fes fes ffes,fe,feas,phes
fes fes phes,feas,fas
ff f f,gh,th,v
fi faɪ phi,fai,fie,vi
fice fɪs fiss,fece,fis,fise
fig fɪɡ phig,feg,fik
fil fɪl fli,fel,fir
file faɪl fil,fiel,phile,fire
fill fɪl fir,fin,thill,fell
fin fɪn fen,phin,feen
fin fɪŋ fing,phin,fen
fine faɪn fin,phine,vine,fien
first fɜːrst frist,ferst,furst,forst
fit fɪt fite,fet,fid
fla fleɪ fal,flai,flei,fra
flec flek fleac,flek,flac
flect flekt fleact,flact,flict
flex fleks fleax,flax,flecs
flict flɪkt flect,flact,fleect,frict
flow flaʊ frow,flao
flu flu ful,flo,fru
fo foʊ foa,fow,fou
fol fɑːl fo,fal,ful
foot fʊt fut,fot,food
ford fɔːrd frod,fard,fort
fore fɔːr foer,four,foar,froe
foun faʊn fuon,fown,faon
frag fræɡ phrag,flag,freg
fraid freɪd frad,friad,frade,phraid
frame freɪm fram,fraim,flame
free friː frea,fere,fre
fright fraɪt frit,friet,flight,frait
ful fəl full,fol,fal,fel
ful fəl full,fol,fal,fil
ful fʊl fol,fun,fur
ful fʊl fu,fol,vul
fun fʌn fon,fan,fum
fun fʌn fu,fon,foun,fan
fy faɪ fi,fie,thy,fai
fy faɪ phy,fi,fai,vy
g dʒ j,ch
ga ɡeɪ gai,ge,gei
ga ɡeɪ gai,ge,gei,ka
gage ɡeɪdʒ gag,gaig,geig,kage
gage ɡɪdʒ gige,gege,gidge
gain ɡen gen,gian,gean,gan
gainst ɡenst genst,gianst,geanst,ganst
gal ɡæl ga,gual,gel,gul
gan ɡæn gam,gen,gang
gar ɡɑːr gra,guar,ger
gard ɡɑːrd grad,gart,gerd
gard ɡɑːrd grad,gart,gerd,garb
gate ɡeɪt gat,gait,gathe
gath ɡæð guath,geth,gad
ge dʒ g,eg
ge dʒə ga,gi,gu,go
gee dʒiː gea,ge,jee,gey
gen dʒən gon,gan,gin
gen dʒən gon,gan,gin,jen
gence dʒəns gance,gense,genc,gens
gent dʒənt gant,gont,jent,chent
ger ɡər gor,gar,gure
ger ɡər gor,gure,ker
gest dʒest geast,geste,jest
get ɡet geat,gete,gat
get ɡɪt git,gite,gat,gete
gg ɡ g,k
gi dʒaɪ gai,gie,chi
gi dʒɪ ge,ga,ji
gin dʒɪn gine,gen,chin,ign
gin dʒɪn gine,gen,jin,chin
gin ɡɪn gine,gen,geen
gine dʒɪn gin,gen,jine,chine
gious dʒəs gous,jous,gias,giuos
gize dʒaɪz gyze,giz,jize,gyz
glect ɡlekt gleact,glact,grect
glob ɡloʊb gloab,grob,glod,gloub
gn n n,ng,m
go ɡɔː gu,ko
gold ɡoʊld goald,gord,golt
gov ɡʌv guv,gouv,gav,gob
gram ɡræm gra,glam,grem
gram ɡræm grame,gramn,gran
grand ɡrænd gland,grant,grend
grant ɡrənt grent,gront,grand
graph ɡræf graf,graff,gragh
graph ɡræf graf,graff,gragh,greph
grate ɡreɪt grat,grait,glate
grate ɡreɪt grat,grait,glate,grade
great ɡreɪt grat,graet,gerat,grait
gres ɡres greas,gles,gras,gris
gret ɡret gert,great,grete
ground ɡraʊnd gruond,grount,glound
gry ɡri gery,gly,gri
gu ɡ k,u
gu ɡjə gue,gyu,ku,geu
guage ɡwɪdʒ gage,gauge,guige,guidge
guar ɡer gar,gaur,guear,guir
gue ɡ g,geu,gu,k
gue ɡjuː geu,gu,giew,gyu
gui ɡɪ gi,giu,gua,gue
guide ɡaɪd giude,guid,gide,guite
guilt ɡɪlt giult,gelt,guirt,geelt
guish ɡwɪʃ giush,guash,guesh,guich
gy dʒi ge,chy,gi
h h f,gh
h h wh,gh
hab hæb had,hap,heb
han hæn hen,hun,ham
hance hæns hanse,hanc,hans,hanth
hap hæp ha,hep,whap,hup
haps hæps hapse,hapth,heps
har hɑːr hear,her,whar
hard hɑːrd hart,herd,whard,harb
haust ɔːst huast,ost,ast,aust
hav heɪv haiv,hab,heiv
have heɪv hav,haiv,habe,heiv
he hɪ fe,heo
head hed hed,haed,heat,had
health helθ helth,haelth,helath,halth
hel həl he,hol,hil,hul
help help healp,halp,whelp
hen hen hean,han,when
her hər har,hur,wher
hes hez heas,has,hez
hi ə a,ih,o,e
hi ə i,ih,a,o
hib ɪb ib,eb,yb,hid
high haɪ hi,hie,hai
high haɪ hi,hie,hai,whigh
him hɪm hem,hin,heem
hind haɪnd haind,hint,hiend,whind
ho hoʊ hou,who,haw
hol hɑːl hal,whol,hon
hol hɔːl holl,hal,haul
hold hoʊld hoald,hord,hould,hond
hope hoʊp hop,hoap,hobe,houp
hor hɔːr ho,hour,hoar,whor
hos hɑːs hus,has,whos
hour aʊər huor,aor,houer,houor
house haʊs hous,huose,houce,haose
hun hʌŋ hon,hung,houn
hur hɜːr hu,whur
hus hʌz hos,hous,has
hy haɪ hi,hai,why,hie
i aɪ y,uy
i i ey,ie,e,ee
i iː ea,e,ey
i ə a,u,o
i ə a,u,o,ou
i ɪ e,y
ian jən ien,ain,ion,ina
iar jər ier,ar,ira,ior
ic ɪk ick,ik,ec,ig
ic ɪk ick,ik,ig
ic ɪk ik,ec,ig
ics ɪks ecs,eecs
ie e ei,e,ea,a
ie iː ei,ee,e,i
ie iː ei,ee,ea,i
ie iː ei,ee,i
iew juː iwe,u,eiw,ew
ig ɪɡ eg,ik,eeg
igh aɪ ie,ai,gih
igh aɪ y,i,ie,uy
igh aɪ y,uy,gih
il əl al,li,le,el
il ɪl el,in,ir
ill ɪl il,ell,in,ir
in ən on,ni,en,an
ince ɪns ence,inc,inse,ins
ing ɪŋ eng,ang,eeng
ion ən on,oin,en,an
ior jər ier,iro,iar,oir
ious əs is,iuos,as
ir ɜːr er,ri,ur,ure
ir ɜːr ri,ar
ir ɜːr ri,er,or,ar
ire aɪər ier,iar,ior,aire
is aɪ i,ai,ie
ish ɪʃ esh,ich,eesh,is
ism ɪzəm esm,sim,eesm
ist ɪst iste,ast,eest
it ɪt et,id,eet
it ɪt ite,at,id,eet
ite ɪt it,ate,ete,et
jack dʒæk jak,jach,jag,jeck
jec dʒek gec,jek,jeac
ject dʒɪkt gect,jict,chect,jact
jor dʒɑːr dor,chor,gor,jer
jor dʒər jer,jar,jure,chor
joy dʒɔɪ jyo,choy,joe
ju dʒə jo,ja,ji,chu
judg dʒʌdʒ juge,jugd,jug,jodg
jur dʒʊr jor,chur,gur
jure dʒər juer,jer,jor,jar
kay keɪ cay,kya,ka,ke
ket kɪt kit,kite,chet,kete
kitch kɪtʃ kich,chitch,ketch,kish
known noʊn nown,knon,knone,knoan
la leɪ lai,le,lei,ra
la lə le,ra,na
lab læb leb,lap,lad
lage lɪdʒ lige,lege,lidge,lag
lan læŋ lang,len,lun
land lænd laund,lend,lund
land lənd lend,lant,lond
lapse læps laps,lapth,lepse,lupse
lar lər ler,liar,lor
lar lər ler,lor
large lɑːrdʒ lerge,larch,rarge,lareg
larm lɑːrm larn,lerm,rarm
lat læt la,let,lut,rat
late lət lat,lit,let
laugh læf lagh,luagh,lauf,lauv
law lɔː lo,raw,lu
lax læks lex,lacs,rax,lux
lay leɪ lya,la,aly
lay leɪ lya,le,lei,ray
ld ld lt,lb
le l l,ne,we
le əl al,el,il
league liːɡ leag,laegue,legue,elague
lease liːs leace,laese,leas,leass
leath leð leth,laeth,lath,lead
lect lekt leact,lact,lict
leg ledʒ lej,lag,lech
lege ledʒ leg,ledge,leage,lage
lel lel el,lell,ell
lem ləm lam,lim,lum,lom
lenge lɪndʒ leng,lench,leneg
lent lənt lant,lend,lenth
ler lər lor,lar
les les le,leas,las,lis
less ləs lous,lus,lece,les
let let le,leat,lat,lit
lete liːt let,leat,lite,leet
lev lev leav,lav,lef
ley li ly,lye,ely,li
liant ljənt lient,laint,liont,linat
lib lɪb lyb,lid,lip
lic lɪk lick,lik,lec,lig
lice liːs lise,leac,leec,lec
lie laɪ ly,lei,ile,ligh
lief liːf leif,lef,leaf,leef
lief liːf leif,lef,leef,lefe
lieve liːv leive,leve,liev,leeve
liq lɪk lic,lik,lick,lich
lit lɪt li,let,leet
live laɪv ilve,liv,libe,rive
lk lk lc,nk,lg
ll l l,n,w
lm lm rm,ln,lb
lo loʊ low,lou,law
log lɑːdʒ loj,lag,lodg,loch
lone loʊn lon,loan,lown,loun
long lɔːŋ lon,laung,rong,lung
lope loʊp lop,loup,rope
los lɑːs las,loth,ros
lot lət lat,lit,let,lut
lov lʌv luv,lav,lob,rov
love lʌv luve,lov,lave,lob
low laʊ lao,lo
low loʊ lo,lou,row,law
lp lp rp,lb,lph
lst lst rst,nst,lsd
lu luː loo,lou
luck lʌk lock,luk,lack,luch
lux lʌkʃ lox,lax,rux
lve lv lv,ve,le
ly laɪ li,lie,lai
ly laɪ lie,ligh,li,ry
ly li li,le,ry
lyst lɪst list,lest,last,lyste
lyze laɪz lize,lise,liz,lyz
m m me,n,mb
m m n,b
ma me na,mi,ba
ma meɪ mai,na,me,mei
mag mæɡ mak,meg,nag
mail meɪl male,mial,maill,amil
mak meɪk mack,maik,mach,mag
mal məl ma,mel,mil,mul
mal məl mil,nal,wal,bal
male meɪl mail,mare,nale
man men men,mane,mean,min
man mæn ma,men,mun
mance məns mence,mense,monce,manc
mar mer mer,mur,mear
mar mær ma,nar,bar
mar mær nar,bar
mar mər mer,mmer,mor,mure
mas mæs ma,mes,mus,bas
mas mæs mes,mus,bas
mat mæt ma,met,mut
mate meɪt mat,mait,made
math mæθ mas,meth,muth
max mæks macs,mex,mux
may meɪ ma,mya,mai
may meɪ mya,me,mei,nay
maze meɪz mase,maz,maiz,meiz
mb m m,bm,n,b
mb m me,bm,mn,n
me m m,mi,ne
me m ne,we,be
me miː mea,mee,mie,mi
me miː mea,mie,mi,ne
mean miːn meen,maen,men
mech mek mec,mek,meach,meck
men men me,man
men mən mon,man,min
mend mend meand,mand,ment
mend mend meand,mand,nend
ment mənt mant,mont,menth
mer mər mor,mar,mur
mer mər mor,mar,mure,ner
mer mər mor,mure
mer mɜːr mur,mir,mear
mer mɜːr mur,mir,mor,mar
mere mɪr mear,meer,nere,bere
merge mɜːrdʒ murge,mirge,morge,marge
mes mes me,meas,mas
mes mes meas,mas,nes
met met meat,mat,meth
meth meθ meath,math,mes
mi maɪ mai,ni,mie
mi mɪ me,mee
mid mɪd mi,med,meed
mind maɪnd maind,mint,nind,bind
mine mɪn min,men,nine,mien
mir mɪr mi,bir,nir
mire maɪər mier,miar,mior,maire
mis mɪs mes,mas,mees
mise maɪz mize,myze,mis,mys
miss mɪs mice,mis,mise,mic
mit mɪt met,mid,meet
mit mɪt mi,met,meet
mix mɪks myx,mex,mics
mn m me,mb,n,b
mo moʊ moa,mow,mou,no
mo muː moo,mu,mou
mo mə ma,mi,me
moc mɑːk mac,noc,mog
mod mɑːdʒ moj,mad,moch
mon mɑːn man,mom,mong
mon mən men,man,min
mon mʌn mun,moun,man
mong mʌŋ mung,moung,mongue,mang
month mʌnθ munth,mounth,manth,mons
mor mɑːr mmor,mo,nor,bor
mor mɔːr mour,moar,mar,nor
mor mər mer,mar,mure,nor
more mɔːr mor,moer,mour,moar
morn mɔːrn marn,morm,norn,born
mort mɔːr mor,mar,nort,bort
mos məs mas,mes,mis
most moʊst moast,moust,nost,bost
most moʊst moste,moust,nost,bost
moun maʊn muon,mown,maon
mount maʊnt muont,mound,nount
mpt mpt mpth,mbt,mpd
mu mjuː myu,nu,mew,bu
mu mjə myu,nu,bu
mul mʌl mol,mal,mur
mur mɜːr mer,mir,mor,mar
mus mʌs mos,mous,mas
my maɪ mi,mai,mie,ny
mys mɪs mis,mes,mus,mees
n n gn,ng
na neɪ nai,nei,ne,ma
na næ kna,ne,nu
na næ ma,ne,an
na nə no,ni,ne
na nə no,ni,ne,nu
nal næl mal,nel,nar
nan næn nen,man,nam
nan nən nen,non,nin,man
nance næns nanse,nanc,nans,nanth
nance nəns nence,nense,nonce,nanc
nant nənt nent,nont,nand,nanth
nate neɪt nat,neit,nait,nathe
ne n m,e
ne n n,m
ne nɪ ni,me,na
near nɪr nera,naer,nir
near nɪr nera,nere,naer,nir
neath niːθ naeth,neeth,neth,neith
nec nek neac,nek,nic
nec nes nes,necc,neac,neth
nec nes nes,necc,neth,nic
nect nekt neact,nict,nact
neer nɪr near,nere,meer,nir
neg neɡ neag,nag,nek
nei niː nea,nie,nee,ne
neigh neɪ na,niegh,nai,negih
neigh neɪ niegh,nei,na,nai
nel nel nell,neal,ner,nen
nel nəl nal,nil,nol
ner nər nor,nar,mer,nur
ner nɜːr nur,nir,nor
ness nəs nous,nus,nece,nes
new nuː noo,nu,nou,mew
news nuːz noos,nus,nous,nuis
ney ni ny,nye,eny
ngue ŋ ng,ngeu,ngu,n
nic nɪk nick,nik,nec,mic
night naɪt nite,nigth,nit,niet
ning nɪŋ neng,nang,ming
nior njər nier,niro,niar,noir
nis nɪs nice,niss,nes
nism nɪzəm nesm,mism,neesm
nit nɪt nite,net,nat
nite naɪt nit,night,nithe,mite
nite nət nate,nit,note,nete
nize naɪz nyze,niz,nyz
nize naɪz nyze,niz,nyz,mize
nol nɑːl knol,mol,nal
nom nɑːm nam,mom,non
nom nɑːm nam,mom,num
non nɑːn nan,none,mon
noon nuːn none,nun,noun,nune
nor nər nar,nure,mor
nor nər ner,nar,nure,mor
nore nɔːr nor,noer,nour,noar
north nɔːrð narth,nourth,nord,knorth
noth nʌθ nuth,nouth,nath,nos
nough nʌf nuff,nogh,nuogh,nugh
nov nɑːv knov,nav,nob
now naʊ know,nao,mow
nse ns ns,nes
nth nθ ngth,nt,mth
nu nju nyu,neu
nue nuː no,neu,nou
num nʌm nom,noum,nam
ny naɪ nigh,nie,ni,nuy
ny ni ney,ne,ni
o oʊ oa,ou,aw
o oʊ ough,ou,aw
o uː oo,u,ou
o uː ou,ue,u
o ɑː a,oa,ou
o ɑː u,al
o ɑː u,oa
o ə a,i,u
o ə i,e,u
o ʌ ou,a
oa oʊ o,ao,ou,aw
oa ɔː o,ao,a,aw
oar ɔːr or,ora,our,aor
oc ɑːk o,ac,uc,hoc
oc ək o,ec,uc
od əd ad,ed,ud
od əd ad,id,ed,ud
oe uː eo,ue,o,ew
of ɔːf af,auf,ov
og əɡ ig,ag,eg,ug
og əɡ o,ig,ag,eg
ol oʊ lo,o,oa,ow
on oʊn own,oun,ong,om
on ən en,an,in,un
on ən en,no
oo uː ew,ou
oo uː o,ou,ui,ew
oo uː u,ou
oo uː ue,ew,oe,ou
oo ʊ u,o,ou
oo ʊ u,o,oul
oor ɔːr ore,oro,ar
oor ɔːr oro,ore,ar,our
oor ʊr ure,oro,or
op ɑːp ap,oph,ob,up
op ɑːp o,ap,up,hop
op əp ip,ap,ep,up
op əp o,ap,up,ep
op əp o,up,ep
op əp ope,up,ap,ip
or ər ro,ar,re
or ɜːr ro,ir,ear,ar
ora rə ra,roa,ori,oro
ord ərd erd,rod,urd,ard
ore ɔːr or,roe,our,oor
ou aʊ uo,ao
ou oʊ uo,oa,aw
ou ɔː uo,o,au,a
ough oʊ ow,uogh,oguh,ou
ough uː oo,uogh,ue,o
ough ɔː o,uogh,a,au
oul ʊ ou,uo,olu,oo
oul ʊ ou,uo,olu,u
oul ʊ ou,uo,oo,olu
our aʊr oru,uor
our ɔːr or,oru,uor,ar
our ʊr ure,oru,oor,uor
ous əs is,ouce,ess,as
ow oʊ o,ou,aw
ow oʊ wo,ough,ou,aw
owe oʊ ow,oew,o,aw
pa peɪ pai,pei,pe,pha
pa pæ pu,pe,ba
pac pæs pas,bac,path,pec
pack pæk pac,pak,pag,peck
paign peɪn pain,paing,piagn,pagn
pair per pare,pari,pear,piar
pal pəl pel,pla,pil,bal
pand pænd pant,pend,band
pant pənt pent,pont,pand,panth
par per parr,pa,pra
par per per,pere,pear
par per pra,per,pur
par per pra,per,pur,pear
par pær bar,phar
par pær parr,pa,pra
par pɑːr pra,pear,per,bar
part pɑːrt prat,peart,pard,pert
pas pæs pa,pes,bas
pas pæs pa,pes,bas,phas
pat pæt pa,pet,put,bat
pay peɪ pya,pai,pa,pei
pe p be,phe
pe pe pea,pa,phe
pe pə pa,po,pi,pu
peal piːl pael,peall,peel,pela
pear pɪr pera,peer,pere,paer
peat piːt paet,peet,pet,piet
pec pek pek,pac,bec
pen pən pon,pan,pin
pense pens pence,pens,penc,peanse
peo piː poe,pe,pee,pea
per pɜːr pre,pur,pir,por
pera prə per,pra,prea,pear
pert pɜːrt pret,port,peart,part
pet pɪt pit,pite,pete,ept
pete piːt peat,peet,pet,piet
ph f f,v,th
ph f th,v
pha fə fa,pho,phi
pha fə fa,pho,phi,phe
phe fə fe,pha,pho,phi
phere fɪr phear,pheer,fere,phree
phi fə fi,pha,pho,phe
phone foʊn phon,fone,phome,phoun
phr fr fr,thr,phl,vr
phy fi fy,phe,vy
phys fɪz phis,fys,phes,phyz
pi paɪ pigh,pai,pie
pi pi pe,py,bi,phi
pi pi py,pe,pie
pi pɪ pe,pa,pee
pic pɪk pick,pik,pec
pid pɪd ped,pit,bid
pil pəl ple,pli,pel,bil
pin pɪn pen,bin,peen
pire paɪər pier,prie,piar,pior
pla plə plo,pli,ple,plu
place pleɪs plase,plac,plaic,plathe
plaint pleɪnt plant,pliant,palint,plaind
plan plæn plaun,plam,plen
plas plæs plaus,ples,pras
plat plæt prat,plad,plet
play pleɪ plya,pla,paly,pray
play pleɪ plya,pray,ple,plei
ple plɪ pli,pla,pre
ple pəl pel,pil,ble
plea ple ple,plae,pela
pleas plez ples,plaes,pelas,plas
plen plen plean,plan,pren
plete pliːt pleat,pleet,plet,pliet
plete pliːt pleet,plet,pliet,plite
pli plaɪ pil,pri,plai
pli plə pla,plo,ple,plu
pline plɪn plin,plen,plien
plish plɪʃ plesh,plash,plich
plore plɔːr plor,ploer,plour,ploar
ploy plɔɪ plyo,proy,bloy
ply plaɪ plie,pligh,pli
ply plaɪ plie,pligh,pli,plai
ply pli pley,pli,ple,bly
po poʊ poa,pou,pow
pock pɑːk pok,pack,poch,pog
pol pəl po,pal,pil,pel
pon pɑːn pone,pong,bon
por pɔːr pour,poar,bor
pos poʊz poas,bos,pows,poz
pose pəs poce,poss,pos,pase
poth pɑːθ pos,pot,both
pound paʊnd puond,bound,pount,phound
pov pɑːv pav,pob,bov
pre prə pra,per,pro,pri
pref pref preph,plef,praf
prem prem perm,pream,plem
prep prep perep,plep,prap
pres pres pre,preas,bres,ples
pres prez preas,ples,pras,prez
pret prət prate,pert,prat,prit
pret prɪt prit,pre,plet,bret
pri praɪ peri,pli,prie
pri pri pre,pry,pli
print prɪnt prent,plint,prind
pris praɪz priz,prais,pries,bris
prise praɪz pris,pirse,pryze,brise
prise praɪz pris,pryze,prais,pries
prise praɪz prize,pryze,pris,prys
priv prɪv prev,pliv,prib
proach proʊtʃ porach,proch,praoch,proatch
proc prɑːs pros,prac,ploc,proth
prod prɑːd prad,plod,prot
prof prɑːf proph,prov,proth
prog prɑːɡ prag,plog,prok
proj prɑːdʒ prog,prodg,ploj,praj
prom prɑːm porm,pram,pron
pros prɑːs plos,pras,bros
prov pruːv proov,pruv,prouv,pruiv
prov prɑːv prav,plov,prob
prox prɑːks plox,prax,procs
psy saɪ sy,cy,psi,scy
pth pθ pt,bth,ps
pu pjuː pyu,pew,bu
pur pər per,pru,por,par
put pjuːt peaut,puth,but,pud
py paɪ pi,pie,by
py pi by,pe,phy
py pi pe,pee
qua kweɪ qau,quei,que
qual kwɑːl kwal,quol,qaul,quar
qual kwəl qua,qaul,quel,quil
qual kwəl qule,qula,quel
quan kwɑːn kwan,quon,qaun,quam
quar kwɔːr qura,quor,qaur
quate kwət quat,qaute,quit,quet
quen kwən quon,qeun,quan
quence kwens quenc,qeunce,quense
quence kwəns quance,qeunce,quense,quenc
ques kwes qeus,quis,quas
quest kwest qeust,queste,quist,quast
qui kwə qiu,qua,que,quou
quick kwɪk quic,qiuck,quik,queck
quip kwɪp qiup,quep,quib
quiv kwɪv qiuv,quev,quib
r r wr,l
ra rə ar,ro,ri,re
ra rə ri,ro,re,ru
rad ræd rat,red,lad
ral rəl ra,rel,ril,rol
ran ræn ren,run,ram
rant rənt raunt,rent,ront
rare rer raer,rear,lare,rir
rass rəs ras,race,ross
rath ræð rad,reth,ruth
re riː ri,le,we
re rə er,ro,ri
re rə ra,a,er,ro
read red red,raed,erad,lead
read red red,raed,rad,reat
read riːd raed,red,ried,reat
real riːəl rea,rael,reel,reil
reck rek rec,rek,rech,reack
rect rekt react,ract,rict
reer rɪr rear,rere,leer,rir
ren rən ron,ran,rin
rent rənt rant,ront,rend,renth
rent rənt ront,rend,renth
ress res rece,res,rese,rec
rest rest erst,reast,reste
ret ret reat,rat,red
rette ret rete,reatte,lette,ratte
ri raɪ ir,li,rai
ri raɪ rie,rai,li
ri ri re,li,wi
ri ri ry,re,ree
riage rɪdʒ rige,raige,rege,riag
ries riz ris,reis,rys,riese
right raɪt rite,rit,riet,light
rise raɪz rize,irse,ris,ryze
riv raɪv riev,raiv,rib
riv rɪv rev,rib,liv
rive raɪv riv,live,ribe,raiv
rive raɪv riv,ribe,raiv
rize raɪz ryze,riz,ryz,lize
ron ərn orn,ern,ren,arn
room ruːm rume,roome,rum,roum
rou ruː ruo,roo,ru
rough rʌf rugh,ruogh,rouf,rogh
round raʊnd ruond,lound,rount
round raʊnd ruond,rount,raond
row roʊ ow,roe,ro
roy rɔɪ ryo,roe,loy
ru ruː rou,lu
rur rʊr ror,lur
rus rəs rous,ruce,ress,ris
ry əri ery,ory,re
s s c,z
s z se,z,ts
s z z,ts
s ʃ sh,ch
sa seɪ sai,tha,se,as
sa seɪ sai,tha,se,sei
safe seɪf saf,saif,saphe,save
sal sæl sar,sel,san
sal səl sel,sla,sil
sam sæm sem,sum,san
sanc sæŋk sank,senc,sunc
say seɪ sya,sey,sa
sc s s,cs,c,th
scape skeɪp scap,scabe,scaip,scaphe
sch sk sk,sc,sg
sch sk sk,sg
sched skedʒ shed,sced,schej,sked
schol skɑːl scol,schal,schor,schon
sci saɪ si,ci,sic,scai
scribe skraɪb scrib,scride,scripe,scraib
scrip skrɪp screp,screep,scrib
se s ce,s,c
se s ce,s,c,th
se s ce,s,es
se se sea,sa,si
se sɪ si,ce
se z e,sie
se z z,e
se ze sea,sa,si
se ziː ze,si
sea siː sae,see,se,cea
seas siːz saes,ceas,ses,sease
sec sek seac,cec,seg
seg seɡ seag,ceg,sag
sel səl sal,cel,sil
sel səl sal,cel,sil,thel
sen sen sean,san,sin
sen sən son,san,sin
sen zən son,san,sin
sence səns sance,sense,sonce,senc
sent zent seant,send,zent
sep sep cep,seap,sap
ser sɜːr cer,sur,sir,ther
ser zər sor,sar,sur
serv sɜːrv surv,cerv,sirv,scerv
sess ses sece,ses,sese,seass
sess ses ses,seass,sass,siss
sess zes sece,ses,sese,seass
set set cet,seat,sete,seth
set set sete,sat,seth
sev sev seav,cev,sav
sex sekʃ cex,seax,sax,six
sh ʃ ch,h
shad ʃæd sad,shed,shab
shamed ʃeɪmd tiamed,shaimed,ciamed,ssamed
share ʃer shaer,sare,shear,chare
shel ʃel sheal,shal,sher
shoul ʃoʊl shol,shuol,sholu,soul
show ʃaʊ sow,shao,chow
si saɪ ci,sigh,sai
si saɪ ci,sigh,sai,sci
si sɪ se,ci,thi
si zɪ se,see,is
sial siəl sile,sila,siel,cial
sic zɪk sick,sik,sec
sides saɪdz cides,sidese,sidez,thides
sight saɪt sit,cight,siet,syt
sign saɪn sin,sing,saign,sim
sil sɪl si,cil,sel,scil
sil sɪl sli,cil,sel
sin sɪŋ cin,sing,sen
sing sɪŋ cing,seng,sin
sion ʒən ssion,tion,sien
sion ʒən tion,ssion,sien,sian
sire zaɪər sier,siar,sior,zire
sis zɪs ses,zis,sees
sist sɪst cist,siste,sest
sist sɪst cist,siste,sest,thist
sist sɪst siste,sest,seest
sist zɪst siste,sest,zist
site zɪt sit,sete,set
size saɪz syze,siz,cize,syz
slight slaɪt slit,sliet,slait
slow sloʊ slo,sloa,slou,slaw
so soʊ sow,sough,sou,tho
sode soʊd sod,soud,thode,sote
soft sɔːft saft,sauft,suft
sol soʊl soal,sor,soul
sol sɑːl sal,sor,thol
solve zɔːlv salve,saulve,solf,sorve
son sən san,sin
son sən sen,san,sin,sun
sor sɔːr so,sour,soar,thor
sor sər ser,sar,sure
sor sər ser,sar,sure,thor
sort zɔːrt sourt,sord,sart,sorth
source sɔːrs sorce,soruce,sorece,suorce
south sʌð suoth,suth,soth,sath
spe spiː spea,spee,spie
spe spə spa,spo,spi
spe spə spa,spo,spi,spu
speak spiːk spaek,speek,spek,speack
spec spes spes,speac,spac,speth
spect spekt speact,spact,spict
spir spɪr sper,spri
spire spaɪər spier,sprie,spiar,spior
spite spaɪt spit,spight,spait,spide
spl spl spr,sbl,sphl
sponse spɑːns sponce,spons,sponc,spanse
squ skw sqw,skw,su
ssure ʃər sser,ssuer,sher,tiure
ssure ʃʊr tiure,ssuer,ssour,ssoor
sta steɪ stai,stei,sat,ste
sta stə sto,sti,ste
sta stə sto,sti,stu,ste
stall stɔːl stoll,staull,star,stan
stance stæns stanse,stanc,stans
stand stænd stant,stend,stund
state steɪt stat,stait,steit,stathe
sti stə sta,stu,sto,ste
stim stɪm stym,stem,stin
sto stɔː stor,stu
stom stʌm stum,stoum,stam
stor stɔːr stour,stro,stoar
store stɔːr stor,stoer,stour,stoar
stra streɪ star,strai,strei
stract strækt strect,struct
straint streɪnt striant,strant,starint,straind
stran streɪn strain,strein,stren,stram
strat stræt start,strad,stret
strate streɪt strat,strait,strade
strength streŋθ strenth,streangth,strangth,stringth
stric strɪk strick,strik,strec
strict strɪkt strect,streect,sterict
strong strɔːŋ strang,stroang,stron,strung
stroy strɔɪ story,stryo,stroe
stru strə stra,stro,stri,strou
struct strʌkt stroct,strouct,stract
strug strʌɡ stru,strog,stroug,strag
stud stʌd stod,stoud,stut
su ʒu siu,so
suade sweɪd suad,saude,swade,suate
sub səb sab,sob,sib,seb
sue suː seu,sew,soo
suf səf saf,sof,su,sef
suf sʌf su,sof,souf,saf
sug səɡ su,sag,sig
sug səɡ su,sag,sig,seg
sug ʃʊɡ shug,soog,sog,suk
suit suːt soot,siut,sut,sout
sul sʌl sol,sal,sur
sult sʌlt solt,salt,suld
sult zʌlt solt,suld,surt
sum suːm soom,som,sun,thum
sum zuːm soom,som,sun,soum
sump sʌmp somp,soump,samp
sup sʌp su,sop,soup,sap
sur sər su,ser,sor
sur sər su,thur
sur sɜːr ser,sir,sor,sar
sur ʃʊr tiur,ciur,chur,sor
sure ʃʊr suer,shure,sor,chure
swer sər ser,wser,cer,swor
sy zi zy,se,si
sym sɪm sim,sem,cym,sum
symp sɪmp simp,semp,cymp,sump
sys sɪs sis,ses,cys,sus
t t te,d
ta tə to,ti,tu,te
tact tækt tect,dact,thact,tuct
tage tɪdʒ tige,tege,tidge,tag
tain teɪn tian,tan,dain
tain tən ton,tian,ten,tan
tal tæl tar,tel,tan
tal təl ta,tel,til,tol
tas tæs tes,thas,tus
tau tə ta,tu,tua,to
tax tæks tex,tacs,tux
te t t,d,th
te tə ta,to,ti,tu
te tə tai,ta,to
te tɪ de,teo
teach tiːtʃ taech,teech,tech,tiech
tech tek tec,teck,tek
tech tek tec,teck,tek,teach
tech tek teck,tec,tek,tach
tee ti ty,te,tey
tee tiː tea,te,dee
teen tiːn tean,ten,tien
teer tɪr tear,tere,deer,tir
tein tiːn tien,ten,tene,tean
tel tel te,tle,teal
tel təl te,tle,tal,til
tem təm tam,tom,tim
tem təm tam,tom,tim,tum
tempt tempt teampt,tampt,timpt
ten ten te,tean,tan,tin
ten ən en,an,on,ain
tend tend teand,tand,tent
tense tens tence,tens,tenc,teanse
tent tənt tant,tont,tend,tenth
ter tər tor,ture,ther,der
terest trəst trest,tarest,treest,terast
tern tərn tren,torn,tarn
test test teast,teste,dest
test test teste,dest,tast,thest
text tekst dext,taxt,thext,tixt
th θ s,f
th θ t,f
the ð th,d,z
the ðə tha,tho,thi,thu
the θiː thi,se
the θiː thi,se,te
them ðəm thim,tham,thum
theo θɪ thoe,thee,seo
ther θer thar,there,thear,ser
there ðer theer,thare,three
thes ðz these,thez
thor θər ther,thro,thar,thure
though ðoʊ thow,thuogh,tho,thoguh
threat θret thret,therat,thraet,thrat
through θruː thruogh,throguh,thru,throu
ti tɪ te,ta,tee
ti ʃi shi,ty,te,chi
tia ʃə tai,tie,tio,cia
tic tɪs tis,tec,dic,tith
tice tɪs tiss,tece,tis,tic
tick tɪk tic,tik,tich,teck
tics tɪks tecs,thics,dics
tient ʃənt cient,teint,shent,tiant
tif tɪf tef,dif,tiv
til tɪl till,tel,tir,teel
tim tɪm tem,time,tam,tin
times taɪmz timese,timez,tymes,dimes
tin tɪŋ ting,ten,teen
tinc tɪŋk tink,tenc,teenc
tinct tɪŋkt tenct,teenct,dinct,thinct
tine tiːn tean,teen,ten,tien
tion ʃən sion,ssion,tien,tian
tion ʃən tien,toin,ssion,tian
tion ʒən sion,toin,tien,ssion
tire taɪər tier,tiar,tior,dire
tis tɪs tes,tees,this
tist tɪst test,tiste,tast
tiv tɪv tev,tif,div
tle təl tal,tel,dle
tle təl tal,tel,til,dle
tle təl tal,til
tle əl sle,el,al,tel
tly tli tley,tli,dly
to toʊ toa,tou,tow
to toʊ toa,tou,tow,taw
to toʊ tow,tough,tou
to toʊ tow,tough,tou,tho
to tə t,d,th
ton tən toen,toon
top tɑːp tap,toph,tup,tob
tor tɔːr tour,tro,toar
tor tɔːr tour,tro,toar,tar
tour tɜːr ter,toru,tur,tuor
tow taʊ two,tao,dow,thow
tra trə dra,tla,thra
tract trækt trect,truct,tlact
traf træf tra,tref,tlaf,draf
trait trət trat,tarit,trot,triat
tral trəl trel,tril,thral
tran træn tren,trang,trun
trance trəns trence,trense,tronce,tranc
trans trænz trens,truns,tlans
traor trɔːr tror,troar,traro,traour
trast træst traste,trest,thrast,trust
trav træv trab,trev,traf
treat triːt traet,treet,terat,tret
tri traɪ teri,tli,trai
tri tri try,tli,dri,thri
tri trɪ tra,tli,dri
tric trɪk trick,trik,trec
tric trɪs tris,trec,tlic,trith
trict trɪkt trect,tract,tlict,treect
trig trɪɡ tri,treg,tlig,drig
tro trə tra,tri,tru,thro
trol troʊl troll,trole,troal,trowl
tron trɑːn torn,tran,trom
trou trʌ tru,tro,truo,tra
tru truː true,troo,trew,trou
try tri tery,tly,dry,thry
tu tʃə ta,to,ti,chu
tual tʃəl tal,taul,til,tua
tude tuːd tood,toud,tud
tumn təm tum,tamn,tume,tomn
tune tʃən tun,tane,tine,tene
turb tɜːrb terb,trub,tearb,tirb
ture tʃɜːr ter,tuer,tur,tir
turn tɜːrn trun,tern,tearn,tirn
tus təs tous,tas,tess,tis
tute tuːt toot,tout,tut
tute tuːt toot,tout,tut,tude
tween twiːn twine,twean,twen,tueen
ty ti te,ti
typ tɪp tip,tep,tup
typ tɪp tip,tep,tup,teep
u juː ue,iew,ew,yu
u u iu,w,o
u uː oo,ew,ou
u ə o,i,a,e
u ʊ o,oo
u ʌ o,a,oo
uct ʌkt oct,act
ue juː eu,u,iew,ew
ue juː eu,yu,ew
ue uː eu,ew,oo,o
ue uː eu,oo,oe,ou
ue uː eu,oo,ou,u
ug ʌɡ og,ag,uk
ui ɪ i,iu,e,ee
uid wɪd whid,iud,wid
ul ʌl ol,al,ur
ule uːl uel,ool,ul
ule uːl uel,ool,ul,ure
ume juːm une,ube,yum
umn əm um,amn,ume,omn
un juːn ung,um,yun,ewn
un ʌŋ on,ung,an
up ʌp u,op,ap
ur ər er,ru,or,ar
ur ɜːr ar,r,u
ur ɜːr ear,ar
ure jʊr uer,rue
ure ʊr uer,our,rue
us juːz uz,yus,ews
use juːs us,uce,yus,ews
ute ɪt ite,ete,ut,ate
uy aɪ yu,igh,ie
uy aɪ yu,y,ie,i
v v b,w,f
vail veɪl vial,vali,vain,vel
val væl va,vel,bal
van væn ven,ban,vam
vance væns vanse,vanc,vans,vanth
vant vənt vent,vont,bant
vant vənt vent,vont,bant,vand
var ver ver,vear,vir,bar
var ver vur,vear,vir,bar
vate veɪt vat,vait,vathe
vate vət vat,vit,vet,vote
ve viː vea,vee,vie
ve və vo,vi,va,vu
veal viːl vael,veall,vela,veel
vege vedʒ veg,vega,veage,vage
ven vən von,van,vin,vain
ver ver vur,vear,vir,ber
ver vər vor,var,vure,ber
vere vɪr vear,veer,vir,fere
verse vərs verce,vorse,verth,vurse
verse vɜːrs verce,virse,vurse,vorse
vert vɜːrt virt,vurt,veart,vort
ves ves ve,veas,vas,vis
vest vest veast,fest,vist
vest vest veast,veste,fest,vist
vet vet veat,vat,veth
vey veɪ vye,vay,va,ve
vi vi ve,vie,vy
vice vɪs viss,vis,vise,vic
vid vɪd vyd,ved,vit
vid vɪdʒ vij,fid,bid,ved
vie vi vy,vei,vey,ve
vil vəl val,vel,fil,bil
vil vɪl vel,vir,fil
vil vɪl vi,vel,bil
vince vɪns vinse,vinc,vins,vence
vir vɜːr ver,vur,vear,vor
vis vaɪz viz,vais,vies,bis
vite vaɪt vit,vight,vide,fite
viv vaɪv viev,biv,vaiv,vib
vive vaɪv viv,bive,vaiv,vibe
vo və vi,va,ve,vu
void vɔɪd viod,voyd,boid
volve vɔːlv valve,vaulve,folve,volf
vor vər ver,var,vur
vor vər ver,var,vure,bor
vorce vɔːrs vorse,varce,vource,vorth
vot voʊt voat,vout,voth,vod
vote voʊt vot,voat,bote,vout
vous vəs vas,vuos,vis,vus
wa wɔː wo,wha,wau,wal
wan wɑːn won,whan,wam,van
ward wɔːrd ord,wrad,ard,wart
ward wərd wrad,werd,word,wurd
ware wer waer,wair,wrae,wear
ware wer waer,whare,wrae,vare
ware wer were,waer,wrae,wair
ways weɪz wase,wyas,wasy,was
weak wiːk weac,waek,wheak,week
wealth welθ welth,waelth,welath,whealth
weap wep wep,waep,wheap,weaph
weath weð waeth,wheath,wath,wead
week wiːk weak,wheek,wek,weeck
week wiːk weec,wheek,wek,weeck
wel wel whel,weal,wal
wel wel whel,weal,wal,wer
west west whest,weast,wast
wh h f,gh
wh h h,gh
wh w w,hw,v,u
what wɑːt whot,wat,whate,whad
what wət wat,whot,whit,whet
when wen wen,whan,whin,whem
wher wer whar,wer,whear,whir
where wer whar,wheer,were,wher
where wer wheer,whare,were,whair
wheth weð wheath,whath,whed,whith
while waɪl whil,whiel,uile,wile
whis wɪs wis,whes,whees,vis
wide waɪd wid,whide,waid,wite
win wɪn wi,wen,ween,vin
wise waɪz wize,wyze,wis,wys
wit wɪt wet,whit,wid
wom wʊm wum,woum,woom,whom
wood wʊd would,wud,whood
wor wɜːr wro,wo,whor,vor
wr r r,l,w
writ raɪt rit,wirt,wright,wrait
x ks ks,cs
xi zaɪ si,xai,xie
y aɪ i,ai,ie
y aɪ igh,ai,ie
y aɪ igh,ie
y i e,ie
y ə o,i,e,u
yel jel ye,eyl,yal
yer jər yor,yre,yar
yes jes eys,yas,yis
yond jɑːnd oynd,yont,iond
your jər yer,yoru,oyur,yor
z z s,ts
za zeɪ zai,zei,ze
ze z z,sie
zen zən sen,zon,zan,zin
zine ziːn sine,zeen,zen,zean`
export const WORDS = `-!:2%
!!&!H
!,M2o
,!47}
!#F
!!!!)
5!A!&.3
!!!!+
,#],[
,!A*s
,!<,V
,#12k
,!)!K!+
-#1!&<b
,!=*s
!),!)
,!=!X#1
-#1!X-7
!!5
-!*,J
!!&:n
!!&!+
,!B2&
,!:!L!+
,#e%!!2
-!:?X
5%W!!!J
!,W
-!3/,
,!S,I
,!37{
!#^!J
!!!!<
!,L7B
-!=8S!*
#!./P
-!D!&!)
!?A!!#5
-#1+%
#+m#W
-!2)4
-!S!1!+
!?@,J
-!,!5!q
!(+!1!)
-!R!X#U
,!2!m!q
-!4!5#R
-!32<
,(+.K!+
!()!(
,!3%!,-
!)5!%
!8L!+
-!S8=!*
!8|%C
-#](W
-!4!9!q
-!),I
5!=!1!J
-!f/u
!>g!;
-#Q!L!8
-!D%!,-
-!D8T!*
-!=)3!Q
!###m
,#1!T!)
-!))9
-#1!1!)
,#I;h
,!--t
!85!#
-!,8<!Q
-!=*.!d
5!S!!%Q
-!<%i!8
-!)+,
-!=*9
-!<!5!H
!&g*%
!.g!;
,*2#!
-!*#_
!(,+%
-!R!!!j
-!2!F!8
,!B8R!*
-!)!U!*
-!2!L!N
-&r#P!+
,!A)9
5!:!&!n
-&Y*v)(
,%6>f
-!2#_
-!A+&
!6:!;
-!3!L#5
-!,#G!8
-!N#g#<
5!4!1!J
!:G!#
-!D.D!J
-!f+?
,&<&k&f
-&~8P
,!*&j!)
-!B8Z
-!,!5&N
-&Y!&)(
-!N!9)*
5#>#F!|
-!,).!j
-!f>0
-!<*{!,
-!48;
5!8!!!J
,)F5[
#.?!5!^
-!3!m#R
-!,!K!+
-!h*t!+
-!_%X
-!,*w%Q
,7w&6
-!:!F!R
!8Y!)
-!(%Z!4
-!(%A!d
,5p%O
-!A!16#
!!&#@
-!2&F!+
-!8%Z!4
-!4.a&Q
!)^)o
,!()|!+
-(4)5!%
-!f&=
,!-=*
!0w-}
!&g#<
!&E#5
#:{&h!,
-!,!9!^
-!A4v
,%5+7%c
,),+9
5!)!1.@
!#M!H
5!,!!%Q
!(,%X
!(+!5!r
-!=8H5Q
-!=&F!Q
-#>#_
,!2#P!+
-!2!L!8
-!A!F6M
,,C!v
-!-(A
-!D8V;)
5!A!Z)T
-!6%)
-!h)6!(
-!D!9)U
!?O(4
#!T:e
-!:%q!Q
,2t!7!#
-!3&F!2
-!,!1!+
-!.3U
-!Q!5!H
-!Q!U!(
-!A22
!<a<|
,!p+)
,:1-r
!1}%h
,#I?5
-!:!!#;
-!3!1!+
-%I#^!J
,<D!;
,3>({
#!f3q
5!i&o&}
5!3!!#}
-!G!L!)
,!l*l
-!4..!)
-%d2h
-!b!!!j
!(V!#
-!A!&!H
-!8!m!^
-!2,K%R
,6y2l
-!<!&(E
#+]!p!%
,*5*r*/
-![.7
-!)!9#R
-!G(T!*
-#e4n!H
-!2%!7t
-!,!Y+H
!/e%?
#*+%B
.!-(a,&)r
,!w,d
!%##b
,+R2Y!>
-!=)3!*
,!!-J
,,+5;
-!(#_
-!:>A#<
-!A!F#<
,-B>s
-!.3V
-!f5n
,%|)1
,#18O
-#]#M!3
-!,,M%Q
-!-*c
-#Q!K!:
-#>#G!)
#%E<Q
#!..<
5#,&1%C
,+W,d
!)/+5
-#]&i!j
-#)!F;,
!,z3|
-!,#9!*
-!:>S
6!l&D<.
-!R!&#U
-!<!Y
##D(J
!4Z
!)c&C
5!<!9!|
-!A!F#k
-!5*h!.
-!D%n!8
5!,!1!]
-!G!k!2
-!l=G
!)O&z
-!<#-!2
-#A!1!H
-!A#c!*
-!D!Y
-&R(V!)
,5e%a
!8}&&
=!E,b:T#d
!,L#}
,&[&6
-!P7p
-%]!&(H
!0Z!;
-!)#P!+
!!9/F
#&)%)
!?H!%
-!,!5!s
,)D+#
-!3!5!u
-)J!5!^
-#I=;
#:p>O
-!4&J!2
-!,!g!8
!!9%g
-!,):
-#A!g!Q
#*+!-
!9p2b
,)I5i
,81-h
-!_!a!)
!&p%}!M
4#&)x#r!#
,:@!v
-%P4r
##D+M!%
5!I)X!v
5!x!5!|
!8j%c
-!A!Y!*
!8m!?
!(z#4
-!I={
-#I:D!;
-!I0,
,9q>:
-!,7|#m
!<2!e
,#I7)
5!I-q>;
-!8!&!H
#??!F5R
-#]#M!+
-!G!m!^
-!D%/
#!E)?
#&H+2
-!3#-!4
,!p!v
!%.!;)o
-!D*8#X
-!<#^!J
-!**w!,
!?.!y
-!3!1!H
-#r5~
-!3!k!)
-!=*.%M
-!:!9)U
,)F!T&7
#<L3i
-!(!&!8
!,s!%
-!4!1!8
,*)#h
!&:!y
-!h#W
!7o%h
-!6>,
!,6!%
-!=.b&Q
,6C!y
-!2!5!H
,(*><
,)/3,
,%x8J
-!8#_
-!<#-/v
-!8!K!(
,;D%9!C
-!,#P!+
5!@.48F
5!6&[&6
-!:!!!+
-!B%/
--%2,+o
,%Y<[
-!3!!!+
,3-./
!5c!y
-!@0K
,5B4/
,%J52
5#)!&!]
5!@.48C!>
-!4&j!)
-49.]%d
,&^>R
-!<!k!*
-!b*t!Q
-#)(W
,(d(&
!2E&+
-!.+Q
,!(2X
-!6&Z
-!4!K!(
-!.6z
-%W!X!)
,0m,X
-!-.:
-!G!g#5
,)](>
!,b#l8.
-.G1+
-!)!F!^
,&P#D!e
#(C#J
-#8!5%R
-!.+}
-!4?V#k
-!3!Z!H
!2n
!7-;R
-!S!m#R
=#/&W!!%1
-#e&G
-!6*M
!6r!>
-!3!9!r
,&n!7#L
!(e&+
,(7!;
-!6)M
-!=!a!+
4#f!%#s
-!z8w
-=_?0
-!4#9!2
!&E<]
6!-#7>u%,!C
-!<>8!J
5#a!&!n
5!3!17s
#&l4>
,!&*g
-!G>6!r
5!(.C!]
-![(P
5!3!1+y
-!B#-!4
#!T+T
-!,(6
,!p+))o
,%*-=
,%3!v
!8]#.
5#/%H!0
,!)(X
,+^)!
-!c9~!%
%-E%,#F!/
5!8!&3*
5#&=T!7!?
-!<!!5t
!7#%h
-!=.t
#(/0y
-!B!K!(
,,&54
,&y)2
-!./Q
-!@)Y
#!P*#
,)_(>
,&y=I
5!I#7!0
!/q)R
-!N!k#X
!2p&+
5!@0F#n
,#0/G
!(;-a
,#:?1
-&Y!a74
-!*(n
-!:(U
-!D!L!+
-!@;#
-4Q->
-!.>V!.!M
5+*8t0J!#
-!t)-!j
-!G!5#m
-!S+f!,
,6G/<
5#K#{#~!?
,#M+~
#,^%N#%%;
-!G!F!r
-#Q%A!)
4%5#N14
-#>!g;-
-!@-]
,%5+7#d
,#&!0
-!A#c,!
!2*!+
-!8!1!(
-!_>=
#9(!F!s
-=5-?
-#8(6
#(,!5!^
-!*!9!^
,,t=B
,&a%a
-!G!a#X
,*f(!!%
-#e%!!d
-!E,j
-!*8?
-%B%~
-!f4R
.*x%@7g4k
-!3#g!^
-!z9o
!<q!%
-!,#G!H
-!N!Y3_
,+:,:!#
5!3!53w
-#)!a!2
5#?&S!0%+
,=q%a
#+!55
-!*#c!R
5!)!5!|
#!.7+
-!i)H
,96(&
-!:);
-!63[
?%#+F#~?c!/
!4=:%
!0u%C
!!&(E
-!G!m)*
!:(!7!?
!9t28
-!G!Z!H
.,U,p)w#~!?
-!G#=!*
#(/0t
-!,!!!8
-%W!!!B
,=83A
-!=2.
-!<!L!H
-&r!1!8
-!Q!X!*
,!-2!-}
.*z>7!{)r
,,/-X
5!Q!!!J
-!3&J.3
!(w!#
!(;-a!#
,76!0!C
-5-->
-!4!g#5
-!<4p#<
#%{*e%y!?
!(2
,/?(S35
-!_!m!u
-!G!!#@
-!)2i:o
,-L1I
-%P!F!^
-#.*P
,3=19
-!8!9%g
5#A!9!|
-!--P
4:A.d(s
4##)d#r!#
!1?)g
,;X(i
#.N1w
5#.#:6<
5!N!&#}
-#H(:
5&%0A(R!?
#<t7f#V+V
,#z!0
-!N%A&9
-!3!9%R
,*_6x
,(F(&
!=[%L
#!@,*
-%=<p#l!C
,(x#h
,+w=#
-!*>>
#?R)-!j
-!<%q!+
,2C(b
5#(#B=N
#){9V
5!N!1*Y
-!c9I
-!,(n
5!(!!%2
-!6(P
,%(;o!C
-!h!Z!H
4%Y!!,)
#%[:^
,)<=E
,(G:M
,&:>#!e
4!p!7*j
##,%j
,&w!75F
-!<#P!+
!+q!%
-!<!5!s
-!t!U!+
,#:6X
,!O<d
#,^%N#%%;!#
-!=!5&N
-#A#-!4
-,u,_
-!W1<
-!6<#
-%P%A&9
-!(4o&9
,315*
#&)%D
-!z9Q
!9d!!1Y
-!<(r
-!c,_
-!D)7!4
-#/5j
-!8)4
-!(8@
!+n2;
-!,/&+N
!#t!2
-!A2/!4
-!3)7/w
.&I9O2=
,%>#3
,&w9R
-!:!&#U
-!<%i!2
#*C!1+z
4#t#Z*[
-!<!&!8
-#(-[
,#:2I
-<V9l
!2|.&
,%e#E
!9f>1
,%*(9!#
#.S+2
-#8!K!(
,%*(9
-#?%<
5,P#N(>
5+;7;&;
5!2!!!]
!#t!4
-*F8b
,9g>a
-!(*8#X
,!p&L)2
#(a3j
-!(!9%g
!?Q)R
!)e6Y
-#8!!#U
##V99+e
-!(!Y!Q
.&t%E;:
-!Q2m
-!-%~
,%>.W!%
>!-#C77!0!C
-!I-^
,&d-p
!.>#b
,#|(&
,&(((
,%|!0
#72)W
##,(0!#
-#>#G!d
-!(!a!d
!*,!%
5!x!1!]
#?C!p!%
!7H2_-9!;
,%*(g
-!h#W!R
!2g7[
4!-3<#d
#%E;{
4.2(k%%
5!D!&%M
-#1!L-7
5#@!!!J
##(<~
-!38(!)
,&w%C
!6N%_.,
4/*!%#3
5!8!K!n
,%>#3!>
!07#H!y
-%]!1(H
-!A!!!+
#([-Y(y
-!-1S
!3+#j
5!P!O8%)&
-!<!!!+
-!S>T
,+D!0
4?^#C1M
,!i#3
5!3!5*-
5!f4B4~
5#2*n!0
5!@&*6h
!<)!/
>,o#%&T!0
-!<#q!,
5(Y%--5!>
5![(O!0
,!O-y
!9B!%
!*_,1
,#+#!
#8-16
-!.5w
=&v)+!!*H
-#8!L#;
-!=#^!J
,%F:W
#(M--
#-R(<
-#D6|:g
5%4%x#E
!*]!#
5!,!&%2
-!6.8
#!@,e
5!G!9!|
,%x837d
,.=1q
,,|9Y
#!@%s!>
-!S!a!)
-!_&G
,*^+s
,#t42
-%]8+!*
,4T!7(J
-!2!Y!Q
-!N&-!N
-%=0>
-!.*S
,!5<}
-!x,K%R
#/k!1!d
!;0&z
-#O8>
5!8!L+9
-!=!5!u
4%.!;)2
,6c8/
5!.7:?Z&#
#!P#i!/
,,3!7)j?Y
#4S)k
-#)()!:
-!f6!
,6s>v
,*p#E
5!W11!~
!;p)R
,025]
,#|!0
!7E!#
!</!>
-!,!X#U
-!@;~
6!--|(P
5#2>X<e
!:E!;
!6?)S
-!t!5!q
-!2#g!r
-!3&F!Q
5!.#v(l!?
!##7a
-!D!Y!*
44Y95)i
!:4!#
4!-#C.8
-!.+U!>
-#?5U
5!4!&(.
#&%&X!/
,*I!7%L
4,o#%%;
#;x*V!}
!*;#Z%f
-!<(X
!!a!2
,)k(S%V#n
4%F#l%%
,-c3k
-!@+U
-!()|!J
-!G#M!*
,4_/3
,#&0.
!,8!>
-!_!g!+
5!5&B#Y&O
-!,).!]
4!B!&!J
,&a+(
,%u<&
-*:.)!3
!=r!>
#?a)W
#&)9P
,>y5A
-!=)3!R
,,=>K!C
-!E)E
4!-#7(8
##(=%
!/Y!%
5!->n&]
-%z,Z
4%#+F7e
-!_!!!(
#/;?_
-#o!U!(
-!<!!!B
,9u+h
5#/#B&,
4#+!%47
!=}!M
5#?&S!0
-!4&i#5
-!<#g!r
,6f1g
-!:!Y
!<J+5
,<:!o+V
-!*!U!(
-!E0(
-#)!g!)
-!4!1!H
-#2>Y
5%d!!!J
-!8!Y
,,B*,
4#f!%(3!#
>%r!%!9!0
5!2!&%M
#!.?%
-!3!g!+
-&~#W
-!4!&#@
,&e,)
-!S#=!,
5#u)]*T#J
-#a>?
,,q!7!V
,%r!0
5!:!K(.
-!A##%g
,6_-8
,!--M
-!8?W!r
-!6+8
-*B!F#<
-!()|;F
!:,!y
-#u-T
!&5/i
5-Q(<3H
-!3!!!j
5!*!Z/[
.#*8u#Z!/
!=6!e
-![%D
4-.!%#d
,#t4.!>
#!T1|
-#O%X
4*p#%&]
!8q=+
>.q,m!{!0
-!A!K!+
4%o*()8!#
-!l*]
5!:!!!J
-!320!N
,;;.H-*
!&:=k
-*E:J
!%.!;.<
-#A!U#5
-!*%n#;
!)/#N0*
#==%B
!)0!,
5#8!1!]
,9r#h
#(j#M!]
-!<!L!)
#,{-g
,%*;t
!-;#d
-*o26
,//(5
,1D#3
!&5&#
,%0=:
!&5-D
-%80z#3
-!A(1
-!2!9!r
,%r%9#J
#!638
42j!%0V
!>Q%f
,-0<k:=
,!-&=
,)G%9!?
!)B>r%%
-!*!Y!Q
5!!(~(q
-!w5:
!(V!)
!1L!y
-!(!F!8
!7V)<#.
-!@33
-!I0g#n
5#)!K!n
,!p&L*=!;
!?:2Q
#&l%:
5![+1!~!C
-!2!5!s
-!@/9
,&[%@!e
-!h!U!)
-!3%n!j
,%o+i
#&Z)h
,1%#h
-&r!!!j
5!W%3!v
-!*#c!*
6*2#C7j
-%v+8
#!E)m
%&p%}#v!7!?
5%4%x!0
5+.0P!7!?
5.0:R(R!?
!1C!#
5#)!F=9
--<!U!)
5!_!&!n
5!*!&#}
-!c9H!#
!2{69
G!6)a%G#v!7!?
##V-3+_#j
,&x#!
5!G!K%2
-#8!g!2
-!)#-
>###~%U%G!?
,25!7!#
,!93d#L
!1j5G
,3Y1V
5!<!!(.
-!.4E
-#6)-!]
-#]2-
-!=2G!+
!+p+G
-![9X!C
,%U;[
6!O%T:q!/
!)^*=!;
-!(!Z!H
464!.?f
-!B!9#k
-!3*u
=(o,.%_&4!#
!?=0o
-%I#g!r
G#K#{#T!{!0
,!93f
#-w#7!/!C
-!69<
5#Q!L(L
#4J)W
!-S*i!#
>#f!%!9!0
,2[#Y6D
4(^?(5/
4%5+;13!?
,,|09
,#1!o
#*4,G
#)}+u
.!-&@%&&C
.-,,Q6T
,-U>q
-%=53!7!?
5!8!!!n
-!6:2
-!G!!#5
-!=!!!H
-!)%!7A
-!E05
!/^&M
,(^,7
-#a,T!*
=!z,y9h&4
5#a!K%2
-!=.s61
-!D!Z!d
#:y%6!s
!?S!%
,!O-j
#)C*#
-!3!9&N
-!->}
5!2!!(.
,*|(S!>
#&H(_!V
#0s:I
4,0!!%1
#.O&_
-!:#9!+
4)k!o9.
,0q!;
-#K6o<u
-!.?2
-#2.6
,4;1h
5(h!&!]
,=s!C
5!t!1!]
!%w%_!w
7#2&^+g(#!/
,#*,l
5!4!1.@
,!O=.
-&r!5!u
#(M--!#
!+X!;
-!6,8
#&>1{
#!P:5!>
4)5!%?M
,)p=V
,#w=g
=#,*x#%)t
-!N.Z
5!E%&)Z
,:v%C
5!3!1?T
#!@+x!%
,>t*r!w
5!I7G!0
,&q62!e
!?9!%
#(B5W
-!-%:
4,w(=9D
-!t.Y!+
-!z8v
!4P!#
-!_!L!8
!.>&D+C
-#O#G!+
,&.&%,%!#
-#O):
-!<(1
5#2*n!0!C
5!6)a%G!M
-%d!Y!2
#(B#i!/
-!A!&!j
,7L!T!V
-!:!&!H
,)P!T!V
-!48W
5#I&*79!V
,;j?4
-!(.[
-!B!X!(
!/!=>>&
-!N#9!(
!1p!M
-!,!1#;
#,N&u
,-@-i
-!x!!!d
,9s:N
-!_)z!R
!&d(7!;
5#,&1(q
-!,*9
-#A!U!*
,&n!7=D
-!6,n
-!W9A
,(%+6
,%(+3
!;f!#
6!w%T.f
#+c)m
!>P!%
#%E-H
!1e&c
-#o#W
4&s#%%;
!91!!#4
#!.%s
-!3.+!+
42~!%#s
-!6>d
5#.*P#3
-!(*v&9
,-K>-
-#6!56L
-!@0d
,1Q.P
-!,%0%m
-!=.u!)
-!I<R!%
,(^?)
-#8%X
,%s,A
6!-)b)w!/
-#A!K!+
5!A,W;(
5!P%S>%!#
-!A!g!+
-!E*W
!:F!%
5!i&o&|
,!W&|
#(j!5!u
-!h!&!d
,<l4c
-!<!U!*
-!(!a!)
,%|#E
-6k-b
#%8-V
4-:#y3O
-!N+a!<
-!D&h&R
,#w9!
-!=.B%R
-:m!Z=0
,&T*@
,-U2q
,&U/T!;
,#w0!5^
,#M(L
-!D!&&b
!%01a#d
-!,!!#x
5![/y1~
,%665
!3v!C
!<C(i
4&/%T-s
#;++r
#<W:f
#!E-j
,:[!v
4.i7u#s
!3K!#
,!O=p
-!G!F5s
#)N&0!7!?
!,h#D4!
!.y%j
,!O3:
-2O)s
,)D#d
-#6&j!*
,&?,A
-!S!&!3
-!B!X#x
-!)!1!+
,*L!o3x!e
,;2:C)j!;
-!@+4
5)J!!!n
-/j%q!Q
--I#c!*
4,H0_.v
-%z!9!r
!1x*%
-!:#^!J
-#6%X
.!-=z(O!/
-!6)M!>
-!)#-!R
-!I+=
,)V7]
!,h=]
-!6+E
,(%%)
-!P6^
-!2!&!(
,!O(:
!5)5D
-!6%:
!7M&+
,3?/0
-)f?!
-#O#P!+
-!,!1#x
5!3!K6*
!7O*?
!/-4+
-<r,E
!=i+<
-!i)H!>
-!4&h!,
,!O%{:/
,0R15<-
-%I!F!q
#)N#&!/
-!G*3!)
!/c!;
!5a;n
-!b!a!)
5!2!&!]
!3M7y
5!I)v)~
!2r./
!:}>D
!;y!%
!/M(!
#!.1o
-!c/D
,7*<g
-!=!m-O
-!A!5!u
,6>:V
!=C&M
-!22+!,
,*^5T
-!:!&#;
-!68x
!%6:*
5!E%u!~
-#>()!3
-!E-{!#
!,]!%
-#>!9!s
5#K6Z&;
!5>*q
!1y!?
5!t!1,D
#0p7J
,(F.#!C
#%[-&
-:|(Q#R
!8r!>
=!l#:.!,?!#
-!b+a!<
-%]5&!*
,&A%p<;
>!O=u/]!0
5!z)B0G#J
,06#!
,)V1&
#&38l%c!#
,7q%a
!>H+e
-!:..!)
-!_!1!H
5!!#T&,
,9E-X
5<K+L-r
4(D!!%1
,3^!v
!7(!#
!21!R
-!(!K!(
52a;6&,
-!@;]
-![,5
,(G:L!#
#%7&m
-!(!&!R
!=b!}
-!:#9#5
##(=h
-%83S
!,s!%+C
!3;!%
!*d&#
!-C%O
-!:#=!+
!!a!*
-!<!&!)
!5<%b
5)y!5!|
-#e!1!B
#!@5O
!:s!?
6#+3n7K
,)L(]
-!-<Y(5
-!)&-;&
-#7.7
5!,!1,D
7!-*&#Y3Q!/
!8a#3
,&y?G
#!E8e
##K&_
4%o*(%%
-#Q!L&b
!?8%p
,)P!T!V!#
-!A&g!8
,.=#!
,!W=x
-!b8*!*
-!4(r
--I!!!j
!;|#h
-!,>9%m
4#&)x#s
-!(88!,
,/8=W
#-w#7!/
-!D!&!B
!4@!#
-!..;
-*B#=#5
-!E,f!7!>
G!I)X!%!9!0
-!t!m)*
-!D!F!u
!&p%}&7
-&~#c!+
,#&0B&C
-!i&p%}!M
,-2!o7v
#%8!9!M
-!.3D
,#&)t
-!I(A
5#?%k3s
,*G0+
-!I>z
!>^!;
7(Y%--5#z%L
-!3.*!)
!4F!;
-#a):
,**>F
5(z!{!0
-!->o
-![/|
-!=.E!B
,#&#E
-(h#G!*
-!4!9#k
#?F.|
!8B#/;d
-!8!F!s
-!3!L!2
!70#b
46w!!#E
,;k1c
,+:7=
-!A!m!^
,#M3l
,!O0-
5!B!K!n
,&<(b!.!M
,##)d!C
,/r+B!#
5!(!&%2
-!6/n
-%W!5!s
4*F!%!.
-%K!X!2
>%>#%%e((
!=4!.!y
!1=(@
,0k3!
,=Z<i!#
-#{;/.,
4*)!!-u
,3F1l
5!I&(!0
-!*24
#,N51!V
#7!!w*%
,,R-t
=&P=c!!%1
#8E%D
-!b!&%m
,>b4L(@
!-;*~=S
-!G)6<m
-!:!5!H
-!f+}
-!4!m-O
-#D7Z
,2y4}
!1F(f
5!:!K6K
!#t)&
41E+J%%
-!@*c
-!A&-!4
,*a0O
4*y!7#E
,&e67!#
-!3#P!+
,#f%9#J
-!S!X#x
#!@+x!%!;
-!@7x
#(j#M!8
!%.!;(7!;
,/=:b
-)J!w!^
5#)!56J
4&5;O%^!#
4%-#V+t
4&^#y#!
!&Z!#
-!2!Z!R
-!)%A#X
,6;&c
-!S!L!)
-<%.x
#,O*D;Z
5+.,34i
-4s7m
#&@<@
-.Q+/
,0[4w
!(z&8
40Y!!?e
,)l8~#[
-!S!F#<
#1i6a%N
-!,#=!*
-!f5m
-!_!k!(
!<s#T#4
-!66g
#%[-&!>
-#@!X!)
,,x%p
5%K!!%M
-#H)M
4&?#/-+
!+/!#
-!=%q!*
-)>=A!!,a
5!4&i+O
-!4(U
>&t!6-A<c!V
-*E8_!7!?
!*>#b
-!B!9!q
-#u;@!>
-!B80
!8Q!+
!#G!*
-!<2?
-!A#^!J
>&s#%&S!0
-+*/p
!)c%_!w
,)G!v
-#?5N
!-v%j
5!c%t))
#.R3@
!5M?]
#&{)?
-!D!L!(
5!@;%!0
4!O#N*j
5!-2#=t!C
-!c,j
#&l-G!V
!2T)Q
#%[:O
-#u;?
!-/#y!y
!.z;C
,&v#j
,32+K
,)P!o>Z
-!E9N
!+q!%%+
##K6n!>
-!=!9!q
%7I2^-9!7!#
-!b#P!+
-#e!m#R
!;g!#
-!:!K!H
-!A5(
-48!F!r
-!4(n
-!--l#j
-!N!a!)
4&W!%!T#[
,.5=H
!=<%b
5#7%V#n
#%{18
-!.6I
-!@.6
-!:+f!R
,#:++
,&T/>
-!G!k!+
,%e#D!e
-!E8{
,047Q
5!-*&#Y3]
/-,,Q6R(I!/
-:7!&#U
!>3!!#4
-!=!1!8
!+@!#
4-1!!*k
5![%V#n
,!O*O-z
,9G.(
-!E%)
-(Y)s!#
!<?!#
5!b!!(L
#&>;_
!+S%,#J
-!b!&!H
!6}!C
-!-;a
.#*/A#|!/
-!./d
,!5!|
4,w(=8d
,6B#!
4(K!77c!#
,;*!~
-!h!m!u
7,C!%=2+u
#)C1b
!)B*()8!#
5![-f!0
!5H!#
-!=!1!*
-!G!1!d
-!B8!!+
5!z,c(5
!)O&z!.!M
%40(4<v
5!4!!!J
-!R(Q#R
!57!>
,!K*g
-!z)H
-&R8)!)
.(K!7#T!/
#!P+r
4/#7&9,
!2w!%
5!c8i!7&&
&*R#H#C#y%N
,&U0#
-#?6,
,,<-6
#-R/{
5!5&B#Y!?
-!*!1#@
#&l&_
4%F#l)8!#
-!=#g#<
,2N.(
##K6e!~
-##,E
7.~)]*T#F!/
,!-<A!>
5!-*&#E
4,t#Z%1
-!4*u
!5}!#
-!3%n#x
-!G#W
-#],[!R
5!,!K*Y
,(d2K
>#w8y#0!0
-%7&m!>
,*N!o/U
!;E>5!C
!;K#b
-!b#c!R
-!-1#4|!#
,!i%)
,/L%O
-8U-?
-!B2>!+
,#+3r
-!D!&!8
!&d!/
-!I;<.0!V
!(t7W
>,U#/%H!0
-#?5l
5!*!1/Z
!+Z,X
,%B&=
-#a!m#R
.#w9;#|!/
-!.:Y
4#{%H%1
5!6%3(Z
-!*!&!*
5!t!1%M
-!@0^
-!6)s
!)p&f
!/s%f
!<N!.!M
!75!V
-#e.+!+
4%Y!.6/
,?N7T
-!2#q!,
!)n%y!M
-!6-=(Z
,%#(M,;!;
5%F#i!0
!%.!;(-
,#z)i
=)>)q!!8f
,%V#n
>%(&&&0!7!?
=;w*V!!%^!#
-%d!&!+
,#+>!
,3#({
!0:!!#4
,*I#[
-!4!!!(
,!W0x
-!(#9!Q
,01)!
5![9W!0
!(W
.(N&3,c
-!B!Z!+
-#]!Y!*
,!O-N
=&v)+!!*H!#
5!A!!!J
=!I)X!%!T!M
5!-&(!0
=!-<z%k3e
-!5*h!C
-!<84&Q
!<Z!#
#4-!Y!*
-!D!&!+
,&y?B
5!Q!!!]
>%u;8#0!0
-#Q%A!d
-!c9%
-!(!F!J
-!=#9!Q
-+-!a!R
5!6(O!0
-!6&u
-!c9=
-!:8K
,)%!~
!)^+]
-!4!F!s
!7N*?+[
!8p;7(f
,+j-p
#9&!9#m
-!R!!!)
-!G!L!B
,#:68
5#?%k(g
-%7&m!%
#!6+i
!5J!y
-#>!9!^
-!:!&!)
-!8(T!,
#,{=,
,!-1_
-!3!&!*
!(c)K!#
!0S(@
,4H3I
##K,*
##(-x!V
5!3!!%2
5!i%u!~
-!l!9!M
-#Q!F!q
-#@%X
,0l>G
%!P#i=|!}
-!i%D
41)!!#j
-!f;S
,)G!%!#
,.h(?
-!D#=!8
,!!!J
5!Q!!*X
!0e!#
47/#Z%C
-#]4q#<
,%-!.
.5X+g&S!/
!0v!?
-!l(w
,#S/C
5#u&x&}
,!i,k,1
-!N%Z!4
##(-Z
5!A!1!J
,!p&L(-
-#2.9
!4[+Y
-#H+n2:
-!6.;
!&E!8
-!A!&!+
.#&!T&A!}
!?+!%
,6P?I
!(e&+,4
-#H1;
%;!*~=F!}
-!=!9%g
,&.;9
#&><B
-!6,,
4,0!70Q
-![3(;q
-!G.w
5!-#B=O
!1r%b
!-C%O!>
-!S!&!(
!?K!#
4&^!7,9
!7n&K
-([-d
,%6:)!#
-!E%D
-!.5q
-!B.)!+
,.5#D!e
-!6;m
!1*!}
!>](k!.!M
5!P&e,7
-%K!U!+
4%(%=))
#!P#S!/
#9}<H
-!4#^!J
!>L+H
,#+!o)&
-!z)A
-!2!!5r
,<h+#
5%I!1+y
,&q,Y
5&q#-!7!?
-,R&V
#9/!9#m
,925{
!-K!M
!6]!#
.-1%@&X!/
5#K#{#~&8
,!-56!e
-%P!&!8
.#w4M/B!/
-![1z!%
,%*(g!C
=(o,.%_&4
,!-0D&C
!0=+[
-#8!&#x
-#o!!!(
5#H&<&k&f
>&n!7#Z*U
,&24,
#+l!K!n
-!3!U!*
,:t!T!e
,+b,#-z
-!i,n
!/V2z
,)l)@-)!;
45h!%#s
-!,!9!q
!-!!!&O
5!c,g!7!V
!=~!#
-!A4b
,?[({
,4:5.
-!*!!#@
-!D)4
#!P#S!/!C
!(20}
-!3!1(v
,6b#s
5#,#y-i
-!:7z!s
,)=%a
-!x!5#R
-!z)A!>
4&I9);e
46F!7,9
#2D(_!V!#
!2L(-
,/N!v
5!!#T=@!V
-!B!Y!(
,*m(]
,#S!0
-!h#_
,9?-o
4#*,m(8
,!W0C9L
.(N&3)A
-!:%n!]
#*7<T!/
-#e&G*-
-!E-{
,8o-8
>&t#%#0!0
-+-,V!R
&,@+P-m#F!/
!6Q!.7_
-!D#=!+
5!@6u:9#L
!9T&M
!6(!;
-#6!&!B
6%o;=*!!/
-!2#9!+
.!O*O(#!/
.!i9K!{!/
-!@&u
5!l##)d!C
#&@3%
!*Z-D
-!Q!!!j
>!-#C#&!0
-!68c
-(B5E
!/K-6
.3L1B#z%L
-!*!!!B
-!.*A
-!38M!,
,!{&k!M
-!@2}
>)D!!&B&,
,%(+3!#
-%84<
-!x!Z!*
-!P6[3c#L
>*z%,!{!0!C
5!W=J46
5%J-L&,
-7D/h
>%>#%%e.%!%
-#o!5!u
4(*#p.J!M
4%(&&(3!#
-!b2)!8
-!D!F#k
=!z9y!7)#!#
/.L0n6t(I!/
,4O+v
5!6%)(Z
,0b)#
-!B%i!4
-!E0%!/
6&?#/%w!/
-!N!X!(
!?L&c
#+!*b!y
-!b&j!)
-!b!g=1
-!E1:
!8n6-
!=!7^
,>M/2
-!I+E
!;u&K
,%B,}
!*;!?
!6A)[
-!-<,
4/l1/%<
5!2!Z)T
.6E!o%l4m
!>J#.
#(C#F!/
!8,1.:!
,%B&V
#<I#N(?
-.-1K
5!,()!n
-%v&u
-<!!!!+
-%K!X!j
!4y%?
!(t#j%j
!-S*i
6&/%T-s!>
5!I&x=(
=#V-3+_,:!#
#!T%~
,&<(b
,%|)1!#
-%{>i
-3P(Q!s
,9v)?
--F#W
-#>!K!+
5!)!1*X
-*d-e#l,S
5&q6=!7!#
,!-<n4%
4(D!70W
5!I%S!0
-!:!1!+
-!6-^
,)V:0
-#>!a!)
6**)}<x
!:j!C
-!D._!2
#!./11n
7#,&1!7#|!/
,;M+t
4-((m(}
5&H#N(?
.-2%@&X!/
-!@+v
5#A!1!J
,9a+h
-&R!g!)
#1u%l!}
,%5+6
!4&%f
,,y<y
-!:!5!q
5!W)v)~
.!-<{#i)x!C
-1O:]
!1,&;
6!l%7&m!>
-(+*{!,
-#68#!(
#,2&e!7!?
4%#!!3p
7!-&*9^#0!/
4#f%O)!
!1s%=
,5C:z
!29%,&8
-!4);
-!</)(|
-#,4N#h
,6d7k
-!A!L!d
-!8#-!2
5!R!!!n
-!.*S!>
#,@+P-m#J
-!B!k!+
#&)9J!%
5!x!5?d
4>2!!%^!#
-!(2A
,%&&!
-%W!X!j
.*0:3%H!/
!5L!y
!1T!#
.%x82#T!/
6!P#i=w4e!?
5#u&x&|
-!G!k!<
-!6=Q!>
5!6-G)t!#
>.2(k#F!0
4>C#Y)#!#
-!x!k!<
-!3)0!,
-%I%Z!4
!5P!%
-.-;B
-!4!k=/
G&t!6-A#0!0
69b!.%w!/
-!W,~
#!T#f1A
,&I9*&#
#!P#7!/
,;W>h
.#+-k<f!>
!+Z++
6!l&D-b
,%*-]
-!=(r
-!l(w!#
-!S#_
>)I%k!{!0
-#o#P!+
-!l5=
,3E*,
-?b!F!s
#%E<>
5!_!9!|
!!!%m
#!P:6*/(u
,;l(m
4#+#C9m
,*|1]!#
!8[
4+R!%7l
,###~%:
-!(#-!4
5!(!!%M
#%[:Z!C
5!I)l)@-)!;
-!S!9!^
!&E#X
-!:2B
,)_0I5,
-!.<(
,,z3/
-!2!k!*
42R!!;i
5#6!&!n
4,H6W%%
#<G&_
!<_(!
!>{-~#r!#
!2S!.
4%3!%#3
,#B&!
,!{/E
,-@%G!V
,7S?-
,!-,}
,!5&%%<
,,x86!%
5!P(x4f,>
-!44t!+
-%W!1!+
,%|)1*5!;
,?<2v
-!61-
-!E(A
-!t!!!j
-#)!Z!*
-#.<F
-!-;}
-!h!&!H
5!A!1#}
-#6+,
#9+7h!P7i
,9|98
-!<#^+~
#*7;b
-!6<5
!+>7.5?
,#I=)
-#.*M
-:c=M
-!3!X#U
-!8%/
%%.!;,4
!4D-4
#&)%)!%
-!I>l
!-P!;
!6O!y
5!_!L!n
-!)!F#m
-!f%~
-!3#q!,
5*o.{#!
5!(!9!|
!+X!!!#
-!@?,
,)n)Q%j
4+j#Z3N
,%-)i
!2x0E,>
-!E-l#j
-#A%/
#?D!p!%
5!@%u!~
!45!;
6!l1[5k
-!27~!2
5!W=K!0
>-:#y%e!0
5!-&?)@-*
-!()7
-%K!U!(
6%o%k3R!/
,!35%
#!P(*#p#J
,&2+K
-!(!L*:
-#.0&!/
4,=){:;!#
,(G:K#L
4(I)g/7
5!!#T-n!#
!)n%y)u)S
-!t!g!2
!:>!#
-!A2F!+
#&38g%c
,?>+(
5!E)=&!
,!O-N!#
,710a
-%z%/
,/.(}
,!p&L(J
,/O!T!e
,%w=?!w
!2]:x
--<!g!2
#*+1v
#9U6&!/
-!W#-#b
!(e#T.&
!<^/I
#!.%s!>
.&A%p<6!/
4%Y!.6.
,9@%:
-!82@!,
-!D!9!q
-(%%:
-!=)6!H
5!6<=!0
-3B1@)r
-!@)Y!%
-!t!a!)
.(p,F*!!/
,&0/_
,;Y!v
-!_#q!,
-!_!&!(
-!,8:)T
5!E#B&!
-!=#c,!
!+S%,#r!#
-!4!&#U
,%6>w
-!6,,!.!M
-!4)z!s
5!h!&!]
>!-%V#0!0
5=l;P!0
!3G%b
-%]!!(H
-!b!U!*
-!E=o%4,;!;
,/X5g
-#2>|2U
-!8!1!2
-!6>k
-!2!F!u
!6i)Q
!/+%f
-!(!F#m
#*1+k
#(C#F!V
47r!.1N
,%t2M
>.U%y(F.#!C
=!c,g!7#E
,&00j4U
,3)#Y.1
!>e)g!M
-%P!&!)
4!O#N*k
,9>2e
-!D&-%Q
#+l&G
6!w%T&=
-!=!1!:
-!*!19{
,#+=m
-!,).#;
,3m.o
-!S!K!*
,&o!0
,%J-M
5!E#B)Z
5!-&*9e
>!-!@%&1X
!<M*6
,(p&c
-!A!Y!2
#&><P
-!(!X#U
,;G#W
-!t!!!(
-%I!k#1
>!-#C%S!0
-!i)E
##,&1
5%P!5/x
4::!!/m
,&w!7%;!#
-!f4C
-!,!Z!*
5%4#z&!
4%J%F-#
5!-(_!0
!50&M
5&H#N0L#L
!1f!;
#<+=R%N
4&s#%%;!#
-!6;s
,!5:a
!*A*K
,&[/@%+
-!b2(!*
-#a!5!H
-!(>N
!/H!;
!.^6+
!:+#Y!?
-!:!1!H
-%=>+
!/W!#
#!T5I
-!W>*
#&{)h
-#O,T!*
,9]%9!?
!0|.A
#*C!5!^
!7U!#
,8h.c5Z
!+I#b
,)a;r
-!:!k!+
4*010-+
!1P!%
!/f=a
!/b1U
!1^2Z
-!2!9!^
#,O*D#n#r!#
!;I+Y!%
-!:#W!,
5!W%3%9!;
5!6;^&|
-!:!&!R
!(c:.#L
4(D!!0]
-!4!&!(
#9-5z#V90
-!,!!!(
5#()v)~
=.I&n8&3t
-!z9w!C
-!h!&!:
#%8)p%O
-!,!1!H
-!-.:!>
5!E%t-W
5!I%S!0!C
,1d!7%L
-=n%<
,*y#h
-#:63!/
#!@,q#h
!9F.n
6!w%T;1
,&/?#&8
#([-Y(y!>
!)e,(!e
5!G&i+O
-!(!1!)
5!6%32V!;
-!3(T!,
-!4)z/:
!=f!%
!*R#H#C(s
!;z!7&O
##,(0
-#A!!!)
<%r!%!9#E
,!-2u
-!*!!#;
-#8!&#;
-!2!Z!d
#.?!&!(
5%Y)q!7,a
#!@%&1Z
4)_0H(s
,&2(i
!0<2P
-&2?U(R!?
,%-:k
-%v0U!#
!:S.1
-,P+4
#&@-g
,<w.T!%
-#26j
4&a!%&4
!<X+J!;
5#{%H*U
=&v)+!7/o
!;L!%
-4x+p+G
,08!7!?
.###~%U:u
60N!.:Q
,!O<0>.
4&/!o:-
5!I<O&}
=&P)u#l.l
,0{4z
,%V<E!C
!)c97
-!Q!U!)
,2f7Y
-)y!X!)
,0c!7#4
!27&K
!+?*K
,;3&]
,*f(!
#!T1H
-!3!&!H
-!D!&!(
-!x!K7,
-!N!Y!2
#)N(0
,#i((
,%S#[
,#*9[
,-012
5!2!1!]
49_!%#d
>#*,u4I)Z
-!-&:!V
5!,!g41
4*m!.+|
-#6#9!2
,-((m
,*G/~
#!64*
-!W6m
,,+3o
-!f7F
#8D9S))
#%E;c
>!{&k#v!7!?
,&.&%,%
%0r:B-H
-!t!F!q
-!*%/
!/4:U!%
-!G!!!*
-#7?*
!:i!-
!/a!;
,*a;5
,#B1W#L
!(c)K
,#S-u
-)f>~!C
,*b#!
-,r;A
5#.)%!~
,>W5f
-#O#=!+
-!2!&!*
!4(!#
,*)!7!M
#!P#i=v
-!i9c)[
.!p%@&X!/
-!.?3%?
,%-#V(u
-#o!9%R
!?7!;
,#t0;-f((
-#H(:!.!M
!(t#j
-!D#=!,
,,/-W!>
,:<1m
5-Q(<+B!#
-!@)E
.+b,#(#!/
-!:&-!8
49n!7+s
!/g!%
4#{-~.e
--%#q+o
,#S#Y>_
,5@8I)u!e
!7%3T
5![#S!0
,8^!~
,*Q9387
-3J30
-!*.*!8
41R!!(8
!:d!#
-#@%i!4
,9x4{
-!2%Z!N
&!P(*#p#F!/
4#*![6l
#(/#*9M
!?6%?
#*4,G!>
-!3.F(|
5(h!&#}
4%r!%!.
,!O=-
-!b!L!B
-%7/5:?
!3W5_!;
#3a,B!}
-.V4))[
-!N!1!8
!+>%l
4&W2W.r!;
!3z&K
-%7/S
-!x.X#X
!;N(u
-!(!L&b
4)I(y!v
.*N!o/R!/
-!S),(v
6#*8z:r!/
!*Z%}#4
-!=2H
,%U&{
4(K!70X
,&a!7&O
-#O#G!B
!+@%+
5![+1!~
4&W!%(3!#
5!P:&=P
,+L#[
.#+-k)h
5+0<j-o
-#u;U
-!-36!/
-&P=d!}
,!-59
-!6,5
!=7!.:#
,%#.m
-)y!!!8
6%(&&7P
/!!(~!!#|!/
.(N!T+T
-&~#=!+
,!-;T
!-[5S
#(a!p!%
-!E/}
=!E%&%4#[
-#Q);
,,v7?
5#?&U!.!M
-!S(X
,%t(]
,#:>)
!0)!o#S&f
-!(#g!r
-!(!X#;
,6p#[
%%0#D%l!!%^!#
!:~*6
%9z0?+{!!#4
=1t%l!!%^!#
-!8!9!q
!1!#[
,%s7R%+
7)>)q!7)<!/
-#)%0#X
,%&#s!?
!03&6
,+01>
,%t2d!e
-00!&!+
!0f%h
-!P?&
-!3!9!q
-!B!1(v
-!:!k!8
-!4#q!,
5,r;.!~
#!.*>!/
4*e#l%%
,?P*}
-!:8960
-!4!9!r
.&A%@0~!}
4&Z<o7>
,!O%{)K!#
-!(!K!+
-!D)9
!<<%b
!(,!56%
-!I<8
-!<!F#<
-!:4g!)
6!l&D+Q
5#/#B-n!#
-%z!F#k
#)C)m
5%4%U%G!?
-#r5Y
-!x!5!u
-!-=&
-+d)L:l
-!6)Y
-#6!&#x
-!t!!(E
,!O1(
5!B!1!J
5!*!&6q
-!W=L
,+^6~
>(x!!#0!0
>!-#7!{!0
5<*#v!7!?
-!=!5#m
#7C3u
-!c%D
-#Q#q!,
,;J#!
-!2+&
,*J/J
4&s#p%<
-!N!U#X
!=y3g
-!(!58s
5!@&(!0
#43-c
-#O#G#;
#,i.j!w
!(~4l
!73#C!;
-#@4d
!?J#.
-!G23
,#z>4
,;v0M
-&Y!k)(
-%v<S!.&7
5#a!1!]
!(2&V
#!T6U6V
,3},6!%
!58!;
/0i8A!%!9!/
5(=>x4h
>#*#/%H!0
-!D)0!)
5!63Z5b
-%z!&!)
-!:!L%m
,%w&;
-!h!U!+
!4W+A!#
,:w!0
5!_!!!n
48k!.4#
!66!%
!0@5K
4<1#p%<
-!:!1(|
5#/#0=^
,,<:8!V
,#Z-J
!/6!#
#+c*#
!-v5+
-!x&g
-!8(1
44K!!-d
-!B!5!s
6#S#Z*!!/
#-4%>%N
!+=!#
=!--e#l,Y
,<3.M
!&d(-
-!x#_
4*Q,i,S%+
,-B>[
,(o,23~
-#w0/
5!c,l!7!?
>&U!.#v(l!?
-)f9j%h!#
#!E-y
/!i,k6S#0!/
,*<.}
,%53&%c!#
4*L!.+|
=!I-q#p8X
,3y*}
-!8!&&b
!44&V
,#+>c5y
#+m!5&N
.*<#V+{!!#4
-!I-T
!6)){!e
!?;!#
#?E!p!%
-!:#g!^
,9i!v
!34!#
!.p5!
5#2%S#[
5!<!1#}
-#,4A
5#(-x!0
,!w/z
,)L2c!#
,/t=X
4>p!%.k
5!637!0
-!)&J%Q
G!@&*)%#|!0
.#I#D+M!%
,+<!0
,*J9#
,0h#!
5!I(d#n
!4^)S
!5v!}
>!O-|%U;Q
-!G(6
,3{6@
-!6.9
-!A!!!d
-!A%q!Q
5!:!1+z
!5o>B
,)=4j
,>I*[
5!G!5!|
-#o!F#k
,+W94%?
4#f#p(q
!>m;4
->U&J!:
!:H%p
!;V!#
.(%,p#0!/
,4?*@
,#*!o*q
-!N!9)U
,<4#3
4###T>j
!4X%y!M
-!B!U!(
!5|!%
-!G!&!+
,&o=j
,(p,F(9
4%J)b>/
!<U9C!>
#*1+k!>
!)O&z!.&7
,3.#!
,39!7!M
,&.<7
-!4!1!d
-%v0T
,!W&}
!<9(f
-!B!9!u
-!h*3!)
!-E%,#J
4)e,(:_
-!,#9!(
--F!&!(
>)F!.#v(l!?
!5V!%
-!l(;-_!?
-%K(U
6-.#p3b
-!B,Z
!6{!#
-!c9k
-!85#
-!E*W!>
-!34u
,,v7<#L
/!E,f!7#z%L
6!-)b)w!/!C
5#o!5!|
!?/#b
,&I9:
4%J%F-#!#
,#f=U
5#(#B1G
!,]!%%+
&-!!!#N!{!/
#&{,e
,+D!0!C
,**)})j!;
-!(!9!r
-!8!a!)
,/%5d
#%#3X!}
5!4%!7X
!;>!%
,&(.%!C
-!<&h!,
.!.5x%~
-##7b
!+I=Y
-!c,~
-!=!5#k
-!=2J!*
5!S!9*-
-!<!9!u
-!D8N+N
#4a9Z!o&#
!:h!C
.=3#V:P!!#4
!17-_
!6H8G
!1J%?
!/(!d
!=e78!>
%-/#y(#!/
,3C&]
,+w-h!%
,#B*l
,&B%G!?
,>@(}
,6v>E
!2s+A!#
,%0>(
-!N!U&Q
##(-Z!>
!4V!%
-!h!!!)
-!)!Z!)
4#:.!,?
-#I:X
,&T.A
#4G5u
,4]3h
#+d-V
-!.;H
-!<!Z!H
-!R%i!8
41k!!7@`
export const PLACES = `;b
@L
H:
;T
r
HQ
:FA
JX
BM
=V
AA
3V
@AA
9E2
=n
PD
4:C*
:=E
o
>f
ID
B0
EI
784%
A:5*
>]
=8M&
f
EY
:Y
FE
QI
@D
SN
A?B
:QY
>E@
9:N*
:W
<_
@[
;=A
Ao
?Ba
>:J
A8i&
@:<
CBF
GQ
;80(
>/
>:=+
HHH
UK
<BB
CGc
Ba
<>E
=e
;8H
:Nv6
bGC
<:N
98B&
=AJ
?>?
lA
48K(
<c
>@P
LMp
LMf
LMv)
::+*
@<H
<DI
BAT
=_
=^
BHG
DK^
GHM
TMY
;c
@[
?8J&
ABN
@:<*
?FC
@;S
@CH
Di
3F;
>DH
DKg
>e
@X
UGM
E:S
?FI
C@S
=:P
eXa
:CJ
:Lv+
MS:K]
RZ
9GH
HS
@BI
>MA
C;O
@FJ
>GI
:Qv:
C=M
?V
L8L)
^JS
AD:
JDL
?AE
I=>
IU
=PD
]MV
=AF
VG
>MY
<AM
RRY
7:M*
TQ
@=A
NC/
9C?
ZNj
<;E
BG:GF
:Nu
LMv-
UMm
PU
Ma
P8J
@@?
;R
WbCIK
SK
A9a
M_
?@?
@v#
?B?
BCU
B:C
Ad
@<A
;:F*
?A@
]GG
CMv=
<KJ
=EG
AIv1
I8K%
:HJ
UGS
:Rv9
=9A
aX:SX
IAH
?80%
:Pv)
?FG
<8I
@X
aMc
NGt
bMi
VIG
JNv.
3?E
E84
S?A
eEH
aVV
:Nr
DMTMb
?:Z*
@>I
OMP
AAA
;g
>8I(
JMa
=GJ
KDE
>PG
VHM
AAC
VLAG@
MX:LN
@Kv,
?HF
CJG
K8P&
?8T&
?GI
UMm
FGV
BN<MJKu
BHi
MMY
VT:Ni
CPD
<Kn
]Kf
:m
=8U
?DN
YMg
:Pv5
:Nv3
bIK
9I
=<I
@FK
HMv=
AF@
BFI
ALv2
:Qv%
LG@Ld
]WU
_df
=:P
AQA
IKu
>KF
>^
BQ:Nv;
@=i
Ca
<Kg
v(
[K]
@DJ
>9@
AJEM^
>GS
?;E
A?J
IMv0
UKg
DHA
M9F
>@C
?d
AFB
YKM
PNt
QL=ICLe
OO
]Mo
:Ov(
;R=
UFG
@F>
EK_
cev+
TGC
AGH
[HS
HS>
A?:
INe
IL
A>=
?=Q
TJ
?W
P>C
QG^
iHc
MJZ
ZGU
LFD
ea;K[
LO?O:[W
_GE
5h
9KMHH
HNRDJ
ABJ
WIK
>K<
PMY
PGY
JMv1
FMCEG
GMv/
ZEY
AVE
^IQ
ENv(
GLRN]
KHG
?>B
>85
@AJ
>i
SLv(
Kdv#
GE<
IGI
AS8Jf
>SG
B@B
;?L
UKU
F9P
EZq
GCD
@BQ
<JN
[R:Qj
XPv,
<JQ
[MK
=?S
^GO
bLX
IW
cGM
@Kv1
XGC
@E;
^RQ
?DA
bN_
Zav&
_H[
K[
ANI
L@=
bR:KA
@A>
:KZJD
:KQMU
=<>
IS
F=G
RNe
G::
_KQ
XSV
9Lv@
eMg
aOf
BKN
:PVU:Kd
@HF
=BB
SHO
FNH
B;A
Da
ZKk
AKZ
:Pu
8Z
=Kv4
<BD
:Sv%
?8Q
RGE
GMv&
A8U
YLc
?ICMV
:Qv<
@DH
PU:IX
NM_
GN;
:Pv%
=?F
GKG
v%
TKa
:IC
9IFS:Nd
OX
?Lv;
SL]
G>I
T_:Lf
]MU
YEH
<Iv4
?BJ
XJ:JC
Qfv%
v6vBl
@?I
KKf
EW:LMR:KS
D:K
?D?
B8N&
DNv)
[B
C@L
:MH
;Kv.
A:C*
HI2
:Ov*
=_
GN:Kq
NKv,
RGL
JGa
;KCLt
?Z
RLf
GMWFK
[P:H:Kv!
JI<
GMKW:OY
=:Q+
cGM
Ad
Hbv2
H?>
RKU
dN^
:Nv1
:Lv:
:Ov+
]K_
]Lv)
KM;Lu
W^a
FO?
UKP
:OIKm
PK[
fMS
ZM^
?KD
@[
=a
:8>
:NvF
EMv0
:QRX:Pf
FLBLIX^
^8@
>Q=
=DE
WK_
G[DQ:K]
?g
ALPR:KY
C=E
:LC
R[:Kl
BNE
<Kv.
ScLKX
OIe
5:Y+
NH
Q=]
I]
EFI
DMv9
JY
@BJ
>CC
aMi
_JN
?O>
XM@GH
K8G%
RLv0
Ce
MJv)
:Pv3
IV:SRGM
FCA
Nev6
cHP
?IF
?G@
RKD[a
FBB
CGF
;IBKJMv(
bLF
GMl
;BG
?EK
:Rv+
BLvB
IPh
:_
?Jv*
CQ:R:LJLq
^XX
EH]
VI
?DW
]Z8KV
aFY
?IH
GW<LFO:K^
>RO
Ogv5
A8U
>;H
VMs
>^
E9O
@?S
@AI
HMFMe
FX:MSLv*
VKc
=8T(
GI<
iKX
WV:Re
RLEKI
@Jv)
>8V
C;W
BJ@I;KX
v/
PS:Rk
HL=
B8O
AUI
pLR
AE>
BMv3
NJv)
OD@
MLI
DMv7
HL:Gc
NK<R9V]
TKX
bMN
F]v4
=MSNv!
EDU
>Jv)
CK[a:KS
KKI]:K[
^Mk
BEF
GQA
YXa
SMd
NKY
:Pv1
9KAICML
VHS
gHS
;d
@GH
F86
Udp
NgYMk
:Nv6
B9.
IMv(
>e
88@
?Jv.
PNEJM
GGO
NS:UZ
E^v4
KLp
XTW
ZP:JW
HX:Nv!
PHr
XY:NR
EC5
YEM
EKH
^:>
ZMY
[Lr
@KNR:NBMe
@AG
NN8
BIv*
OMv+
=LvF
Q8K
:FR
TG_
PZv4
Odv*
UY:Ms
Cd
HMv&
=H?
:Lv1
O^
=b
dHM
?ID
^D
@D?
EJA
FMNLa
^HW
SMa
=?I
DH@
A:C*
GR:J_
?KJ
I_v%
jGN
FMv:
OKd
aMd
OV]
NLSLU
Kdv#
J@C
NLt
?Iv#
LeILk
BLTMd
>Ag
b@
OMv-
VKZ
=SF
LQ:Kj
LMg
=JK
_TQ
_YO
F:L+
:MVMb
<@I
[U:Kv(
@[
DNv<
YH?FD
;M9NLKBJK
IMv1
XKi
]MO
QKc
jPh
YJj
KLv(
QGRJZ
A=I
:BM
gHP
B<J
FF?GE
aI>bZGE
RKi
G@I
SMd
INQLX
>Lv3
aW:L_
58I(
8BL
L8H)
Kdv6
I9I
WMZ
PK@MU
PL:Hb
KE:
[H>Ja
WR:M^
3GG
<;B
CMRJ_
GMv*
VKX
9KYS:U[
D;=
:e
dJe
aM=M^
HGa
ER=
:SdMM
EXCLo
9KQMe
_Kp
MR:MGLr
C=L
EMAJ:Mk
;KMJj
YMv#
[MJ
YXj
MLe
Qgv(
:Ov3
OJLZ9K^
J;C
?@G
JIn
:Nq
LJv-
:NX_V
:ISM_
^Mb
@=,
?Kp
:Lv&
@CI
ZQ:Jt
UM[
NIg
:L[K^
>LF
MW
YYi
QMj
=N:
VZ:KX
BD-
DGH
?Lv=
:Ov=
IK_
GNF
E8F%
ZKf
RV
L8E
?RE
AS8Kj
dFT
:SYa:Lo
:XQJh
Za:KZGD
FKo
C>J
=Iv*
PLd
[MZ
KMAKm
iSM
_]h
ULr
[Mb
kLY
?8Q
9Lv,
EM<Kv1
=JRMv!
VDH
e_[
[9@
>GF
G9B
:LM[:KX
MKe
<KD
hM9KX
VIS
AM8Mh
:OMKg
@Jv0
<EL
CICLr
YS:UQ
TR:MP
JLVGM
SQ:Lf
Fa
SE
Wb:KALt
LI@M^
TM^
9Jv+
<8M
AIS
XMm
PJv#
eNj
K;<
>KHS:Ki
>JI
>:8+
_EJ
MLj
=?L
XJ_
HMv1
_cv!
[]q
BGG
jR:J@
PKv*
HW:Kv!
Icv5
TGD
HM^La
Q[
FP:Lq
E8G(
@Lv,
U8D
C;J
^GT
:NYMa
AM9Ma
LK]
>IHLq
9;T
BCE
RST
<d
ebf
nR:R^
;BI
Tau
EAL
=:_
BJv1
@:N*
LU
^KU
TO:S:UX
GM:H8Lq
?BP
:Sv2
G9:
OS
=FL
XMV
=DG
PiWKHLV
DX
]Z:Mc
PJk
=FO
0NG
fbs
HMv7
LD>
AKv#
AAY
:>N
VMV
Ulv?
SKb
LJWM^
H8N%
:HB
LS9KCKt
HJa
;Kv8
aR:JU
HL8Lf
:Nv/
K[
]R:Qi
SRX
IY>KPLu
>A?
JK?L@MZ
JMv0
=8R
FAN
_R:X^
aMZ
9Iv!
AS8Lg
O?b
:PA
Q[:Lf
ZMc
ML
F?L
gGK
7IK
F=L
=Kv7
MKv-
eMO
OGv)
YHT
^HU
IKv(
DJe
TLj
CMUHV
=j
?IY
MM:GZ
;Lv+
RU:Mv-
hMZ
_U:IX
JMh
_R:PZ
HL@Lc
?CA
:ScGP
>Kv(
WB
SKQ
>AS
fMCHZ
;Lv:
GLWKo
BDD
JT:KAEI
bHj
@Mv1
<KHLEJS
?K@
:Mm
ZY:Q_
HAJ
F?D
RNn
SMv:
ZEK
?8L(
NMNGM
=DE
MM<Mv&
DLv,
QMv*
_a;IJ[9K^
:NMJj
=KPZ9KW
>JTa:KX
QI^
AKM
a>I
FA@
<DN
FMRJb
QKh
9LaP:IJ[:Kd
:SUY:Pa
aMX
@GB
K<G
?V
:S:KNM@K_
TZ:Na
AKIMk
]VO
YMZ
B8I%
:Rv*
DGK
=c
?BJ
QKf
;KbJR
]Mi
PP:NQLv!
YM9DI
=KI
^R:Rv#
J<@
GQ
F_FK<M9J]
WJ[
SBA
FZAQ:KOKv(
DKd
DK@KGIR
=Iv<
B@I
ENv,
ZV:Nb
PL:H8Lv#
OT:Lk
WLCHA
J[:KDMh
OMv%
5=
?Vv7
>Mv1
FX:G[Ma
XP:[v.
VMe
;K^^9KS
I8<)
=Hv=
>8Q)
@8T
?@O
QMv/
ZFP
TKl
>BA
HaIJEMR
>I@
CFD
:CD
I?K
_FD
]Ln
EKv%
FAE
GNv%
@:q
GZ9Lk
LdZMi
IZk
WR:N]
HIg
>>G
OY9Ku
]HR
H]HSX
:Rv%
@Jv1
_MS
?LH
aLH
W9G
PK?MO
@K:J:MOKv%
RMv5
88[%
]Mv4
?QF
:O^JW
THM
<Kv8
KMv(
:PRK]
DS:Nv3
OKX
^Ma
PG<R:Ni
Ec
NLNMq
cMQ
A8E(
9ILGN
RJ8MP
FXMJg
SL>IY
SGK
HWo
CMv6
LQ:Jc
[=8
Rev+
RIW
D8O%
XR:Nk
L?4
PM:IFIa
JW
Cd
EZAKGIR
8KjP:Ja
CN=
GWKJh
=>F
[R:Re
<HN
XZ:Ki
A_
ALKS:Ki
sKR
=k
H8A&
LW:Kv(
D9H
KK[
?@N
CJv6
]Ln
<:R*
eJb
K>L
PKJEH
OHDGQ
>d
PKL
T^:Kv#
?Jv-
LMv-
sMU
NMq
hJZ
>KEG[
DLv9
cGP
;Kv:
TV_
RW
XR9IT
YZ:K^
:Pv*
G?:
WJ:JF
?Kv+
@NfF^
:FR
_Kd
IAF
9Jv?
ZG]
?CW
BJD
GMWGL
YLX
Ga
ZKN
@N?KGLv(
OK4
<KJ
:QNMHX]
@=9
Rav0
XDJ
CMTMl
ZMt
=ZE
K;F
kHG
BIH
=HK
aM^
RMk
BMv!
^I?N_
H:G
@?O
^Lb
>QF
EBG
XK_
YNm
YKRGD
Z]G[[
PQ
>=D
EKALX
A8R
<KJK]
CKm
cIR
kXY
KM:Mv/
CIl
PWv-
TLi
[HK
QWBKG
^Zc
YMv8
C=E
CMIZ9KX
PR:Kv#
PF_
XMv&
GMv%
ZHb
FN>
RMP
9UK
I8J
@<>
TR:RIIP
aV8KRHD
;Lv3
8:()
98@&
[?>
QIPLN
MBF
ZLX
<DG
LV
?O:KIJl
8KbMc
@ND
GMv/
RLY
WK]
>Lv9
qKk
:Sv2
@DF
ZMv#
GJs
BLv0
NJT
YMf
LMv+
L?9
A:N
D8P%
XK[
VNu
QJ]
g]b
@MYNg
A;N
VP:Kv(
PMEMv1
T9<
ELGJf
@IF
PGL
hdn
GFD
>GG
]U]
ILPJn
^MS
hGL
kHf
ZR^
:Nv/
IMv1
^Ma
@BU
>P=
bao
XGR
?8J
ZXb
:QA
@Iv!
=Jh
OLKLu
>;L
RMZMi
MGB
BIK
J^PNj
UKV
LKZ
R:K*
FYq
PMMKG
F_v8
PBF
KKe
JMRL:KAKZ
A9N
=WB
WM:Mv,
PM<KHLv%
JbKKJMQ
[LQ
PJo
PgYS:J]
bLJ
_Nf
=LC
G;Q
:P@Lk
QL_
OZSLh
NS:Oa
YGF
v!KQ
WM
;@F
Ph]Mc
9Kv&
=Kp
VT;KW
BMv(
=HJ
_HO
=>U
Ngv2
FMv3
RR:Nb
jMC
UKv#
[SP
>DG
_>
BFE
[GT
JBM
J?R
9Ip
mL]
HO:Lp
aME
AM]IZ
AIK
9Lv1
?8Y
EMNT:KKLv(
XHX
fNZ
TMv0
I[o
LKBMZ
@8j
]HS
ZZ:KIM[
>=N
OM]
^Li
@O?
De
]8M&
oGB
?8]%
PPDJJ
<>O
ORU
AK?Kp
:OH
cJW
:Tv6
:CO
RLRb9Lc
FNGK:I8Kv!
X=P
>PF
a_:Ij
P:=
OJ=Kc
BMgb;Jf
XX:Of
BG9K_
:Rv>
TMj
GMv>
AI?Kj
YNb
MNv)
bGC
FN;I>MFMi
I9I
gEL
=^
ZN^
FKQLq
HMv+
=Kv9
@FM
SLc
@M>
=>H
LGi
NZ:Ki
LFC
D8F%
]MV
^S:PT
bLW
SLo
>AI
PD
YNj
H?.
LM;R:We
PK>II
QNHVY
:EF
>Jv0
>CF
XJ:H<
S8H&
MT:OVOj
WY:KX
VIY
aak
NK?W_
MLLMV
Z[:KV
XKa
GNbIk
;c
BOUMj
PJ8LW
QMd
SMQ^:Na
HZv>
@?T
SW:Je
^M9Mv#
@CF
<LJ
:Mv&
@AR
:Kv&
pGR
UMR
:IF
GM_
]MEHK
:MvD
@??
YMa
ET:PV
YNEXX
FGT
PI:GE
=:N
:KNL9HF
=Lu
;@T
AS:NMEH
^J_
>?H
BHE
QK=JD[b
Ta:Im
LH@M]
UMg
?HK
>WC
^SN
<CJ
T[
LfWLm
AKQMU
FJp
;Lv;
Oev1
^IH
OKj
VS:Ni
ML:Kb
;DX
:RYM_
?S>
:Mv(
L8G
TT:J^
;Lv0
E^fKe
P9J
[HS
J:M*
BWv3
PQ:NU
_Nd
B>B
BMR]:Jr
>=L
@g
ZU:KKR:Ks
9Ii]:KX
VMS
I9-
Nd^Mi
IU
TH
[B
E]
?@@
VQ:IILv)
KLs
_K?LP
bHL
@Iv1
]IR
HMPKc
Kdv6
NKX
WLs
88E%
:N[Jj
WM:Kn
GLPLILU
GLv8
>MhMn
UY_
E[v1
Ndv1
XI?Ma
]a[
ZJQ
cMR
WY9Lg
RLv#
US:Ms
K^OJ^
?>K
]I@dZa:Ib
B@;
OC@
cIb
<IM
?]
?A[
?m
CMPN^
EDL
MK:b:Ke
YLb
tJH
:NCLj
DIv&
:Sv3
:Nv8
8HG
lHU
VKa
@CF
^S:JZ
PLv-
[TK
FMNT:Km
VM:ZGMHLv!
@>A
NR:PZ
@>S
[Jc
^Z:Kh
<KBKm
XMKMp
VLe
SKr
BMbMe
v!Me
B9N
IMv7
nT:LF
ADG
eK?
EMv4
RT:LLLv#
:Lv=
TN
LQ:Jb
iMS
Y^:PCJY
PLn
HM?
UU:S:Iv)
FKv,
FK>MBNZ
:KOJk
lJP
@B>
@8L
HC3
Nf]JY
UL?S:Rf
[S:Mm
98X)
B?H
^JZ
a@
Nfv?
BFJ
R^9K?Lq
:Ov%
OKHNd
fH@
CLS_:Ln
WT:MDJ<Ml
VLr
CJm
dca
LJv3
BKKQ:K_
<@T
ANq
LJGMAMY
?EU
PMf
H[BLr
ELk
IbKK@L>Kv!
CMCLc
FMRM]
]Q:K[
?X
^Md
FCI
A[
?=V
CG?
[LT
OMBMJLu
BMSLc
fb:Km
pR:JD
aMP
=8O%
?M_K:Nk
KMu
ZRU
BMv=
J9:
OMm
9IK
ULr
HNWR:Kj
WNX
IW8LAKo
AIv#
<@G
NGA
OMi
?GF
RMAKIKq
:Pv2
TK8J[
<KRGJ
;P>
V8M%
9Iv.
?Kv,
NKW
SNa
[S:R]
UKc
Q=C
LS:Qr
VKe
?CI
Xd;KU
=KgGN
HR:SUGD
BIJJe
AS9Lk
^Ma
BMS^:Io
PLn
HMKGEZ8K_
KLOY8I?Wf
@G=
LMl
YWY
OX9JZ
WOl
;8F&
RLj
:9J
XNV
<JTMq
t
LJCev&
HD>
>PD
YMt
NJLZ8KKJb
>8P
GNKT:Y:Td
@M_Jl
@LP[:Kv&
CKELa
D;@
bMX
;ZA
;E6
aNd
;<I
FLILHLv(
:CQ
JMv&
;=K
C9C
AAG
<KMJi
>Kv8
IMv5
=c
KKq
^MY
AHE
OK<Me
_aIMW
XMf
?TD
F8M
?AN
YMS
BJAKj
BMhGB
?Kt
^RR
AAD
;KD
O8P%
=Kv9
OMu
GM<
QKMKW
]LY
^JY
FZv.
KdfLj
A:;*
BMNLt
FH8K^
:<<
Mv!
kJJ
:WQO_GL
BMv<
SY:O]
:QvH
[R8Nb
PMk
:AS
HR
:8?%
jMX
WP:HZ
@<W
WLI
VIDM@Lq
XMe
CMo
VKY
PdYMn
?M>Lo
@H9
F]v8
:8E(
JR:Lf
@Jv/
gNl
CJTHR
?Kv,
NV
;?:
OV:RKGM
aFD
UNq
SP:Nm
DZv=
^V:LQGM
>JJ
QJk
GMv6
=Lq
WS:Op
<L^ah
?i
AMSMp
dHS
WX:M[
@E@
gK[
PR:Ub
fGK
KMq
=KKVX
QMv/
:Nv5
I<<
VS:I[
?Lv1
PFL
^Q:_:N_
:PKMh
U99
MP:Ld
:TLLr
BNs
9@M
[L
DT:S[
Ndv/
::L+
cHG
Q8H&
YLJ
RMDU:TX
LNv.
MQ=
MJ^
bKO
WM[
WY:LBKv,
F[CQ:Jv#
JS:IX
?GK
Q_:I?Kt
;K^HS
IK9IL
D^GKALO
HN?Kg
lKR
CDL
P8B&
IcNS:LZ
S_:KCLp
SM^
@ID
GDA
^Y:NP
KeSMl
CMv%
VJp
MV:ISGE
TJ:JC
@:=
RW:Oh
HMMS:Oc
TIg
;R
VVc
ZFI
>;X
=f
:TJLDIR
KMv;
@:O+
XJN
OG@Mv+
<KI
VJE
GBF
PfcL[
GQ:Kv3
qa:Lb
KdULEM_
^Mk
PGF
:RALCKg
GC>
aLJ
ULr
HX
fMX
MM=Kp
U_;Ip
KJDev3
;KJ
Kd[Jj
LMB
SMv2
daj
SR8KOLv*
CHH
;KDKGL<Kq
ZR:Sv0
;CD
:RXU:Li
]GK
eGL
DCG
IJ;MIKv%
@=A
SMHMOKv%
?M@KTLu
:Lv7
GMGLDKG
:Nv-
laf
?8U
=M@GCJl
?Iv#
GWv*
e_Z
^Y:KJMe
;<N
:Nv2
ID?
GK9KY
<Lv/
TY9KMLk
JMRJV
@Nv5
AP>
:TSMGMm
EV:PMLAJW
JMKLo
UJbMf
]Lp
PT:OUOHGI
PR;
^M9R:Za
LNCJ:[a
@<T
;@F
G_ia9L@I_
HbQ]:KJLv#
LIZ
=JXFL
QKS
KB6
P^OJi
OQ:ONLv#
B8G%
VU^
BM[Mb
FIC
AKJ
RLv.
^LU
OUn
FLe
HNv6
YHP
JJv#
UKW
sdm
DMv7
OM<Ii
>KH
c]:KUGW
OWZ
PL?Lq
LV;Kk
HJm
XbFKn
JLu
A:<
?Kv8
[8A
T8G
INn
VMCGa
[UZ
DN:LeNh
GMZMn
:SOX:RD[a
:QvB
RNe
]JBKY
ELq
AAH
iMj
PU
@GA
@@_
JKAIDLT
DLR_:Ib
>R:Km
MR8Lv>
NNNMq
>?H
>Kv1
QJv#
BIK
XO:Mv*
bKQ
?EI
:N[M[
JGBW:RJKv!
ZIf
^K:J[
JeJKn
UW:MCLv+
9Jp
N8C
WGV
BDO
@KSFN
Yei
]JZ
OKv!
=>A
MLOJi
=MAWMOIKN
:Mv/
NLn
@P:LKLg
@8N%
F@F
<LTV:SW
RV:Ti
EMCL9KPLv!
RL<Mj
ZLY
iJu
IW:Oo
@m
?8X(
UH:GY
ULO
<8V(
MJ=
A8?
:RZNe
=KIKJLU
J?>
bdYLI
BQA
NR:OCZ^
>j
QMl
?8P
IW>KAKo
fM]
eJW
UP:JAKv(
:YMMV_:K_
PdXMp
A>I
<KaMc
9LcMFMd
YR:M?Lv!
EM8KAJa
D9N
GAE
VF8
^LF
HJl
>BK
UR:OJMHLv(
PR:XOLv!
SMv(
:N[MR
IM:Lq
:MCLo
aMR
?M:M]Nm
NG^
DQ:Lv&
QKp
@e
ENeLX
=^
GQ:KPLp
SA3
CMv6
mM]
FBE
>Kv:
HDL
Bi
:QPX:Ng
iHH
AP:Mv/
GMANb
v*
ZX:OX
GS:Lv)
<HB
58^&
E]_JJ
HMLV:ITGI
;G>
iH
=a
WLFGe
:Qv,
QKu
ARE
FR:Sv1
EB>
KLLHL
RJe
^Mb
UMAP:U]
ZGB
RJ:IQ
UMl
OK[
aM=Kd
[Nh
LMp
DL<I[
VR:GP
:RNY:Nh
=C;
@9?
bK<EAGD
RMo
?Kv;
SMv>
Z:M)
BR=
@Mv=
CNv5
KBC
;8V&
HU
AKUW:Qv(
OGa
A8[
Phv<
:Kv.
YM@JU
NMd
AMv9
EKv6
F8P)
MU
@S:Pr
CI_
cfZFI
MNu
dDG
OKT
D8B(
=RD
:Qv<
G>I
GGTMX
<IN
UX:MX
:Lq
KSJHZ
WS:Lg
WKW
g_;Lc
NMENU
O^
HH?GD
:KOKn
fFL
DR:Mk
@GI
JLLJf
VI>NSIi
BLNP:On
?m
W8G
KR:KJKq
Fp
:QSNALL
TMP
:<N
>MRJi
ka9L8UW
WU<Md
OS:Jr
:S<KJX^
Wc;KHIP
]<D
]Ma
>BI
Qg[IJ
jFG
NMSMm
VNJJ_
iIN
Nd
VIU
JS:K_
eS:V[
TLOLJ
Wbo
b<J
PMp
HXELs
NG;M[
XP:K]
]MY
:O[Kb
GO:McLv#
MS:Qk
[Jl
P8F
:AA
mMv+
@?Q
=L[Jj
XMHLv#
9LVGI
ZAD
<Y:LKKu
NMd
ZGA
H8B
G@@
A@L
PMONv#
;:^*
eZ:Q9V_
=;D
CKc
:L^R:S_
@?D
EKC
GT:JTLv*
[NALp
qJG
<EB
HHG
PLIP:YPGJ
XXv!
?J_HN
N?I
@Lv7
?S=
WUV
HLi
<OK
:Pv/
OM<Ke
Z_:Ku
^LR
OT:KNMMIO
HMMS:PZ
LK:Kg
^T:Kb
cU:K_
@HB
XN;Kd
]GL
=LF
>b
9L?Mv%
>@I
<@N
MMv,
API
^LL
=Z=
PMm
^Jv(
PMMMq
GLKIl
EW:HZMk
_GJ
FUZ
?GB
GMv4
68P(
bDG
V:?*
S@O
=M8MPMp
CLv2
VGk
?JK
YR:O]
VX:ODN^
:Rv6
BS>
:PRNm
ZM8Ki
BNQJg
eHC
D^@KLMm
UFK
LKVMh
TR:LDMc
ALv1
RMP
^Mv3
WM8Mm
A>D
>HC
2s
TDK
PWZ
VL8KY
=>Y
;Jv+
eMV
:Pv,
NLv!
YMv)
LAB
TV9MY
XLe
FCA
NIm
TR:VY
^MN
qM^
=DI
SW>IT
cGL
_UU
ULV
cHY
@BI
LfRL?J:^j
cMSE@
=BF
NMOL8GF
@LVMs
<MG
QKMNo
LR:Pv4
=CG
9Ie]:Ld
<8G(
HcTJc
:ORZ9Ks
OfZJO
HD?
GLRKg
@:P
GMTMk
PLLLa
MMHMCIW
UW:N^
fNf
GDO
LMJLv#
:LjHR
]HT
:N:Nv=
MP:Ku
EMQJCNu
ac:I^
@>L
=<Q
<KUL8GK
H@D
??J
]LK
WT:MDHa
i]:Lh
WGt
P:M
OL:R:KS
JMt
=@I
FI@
@=9
?DC
EMO]9Ir
:JZMX
ULHGd
TMR
YGQ
INU_:Ka
TId
BLlM^
XLX
LfvC
>Kv&
TGBFF
EJr
aK:H@
RMDGH
KKAKo
NJL[9Ko
hL>
@NIKc
]a:KR
<S:LJMn
VS:Tg
VMCKo
MR:Qc
GNWLq
TMGJ:MP
XGS
MKFKG
YHi
A?M
RMW
H8N
KS:Pe
cFR
YLv3
^J^
VL^
:Nv*
FH?
;E@
@8P%
@H=
PLo
[Ph
aMe
YLv,
dMf
?DO
^S:I]
MM9LINv(
ANWMr
BHP
Ma:Im
I<H
iHU
XM^
@Kq
LMn
]M]
:Pt
PgPL_
@Lv6
CK8IL[:K^
ON:Ib
Ub:Lv<
W:?)
=e
]_DMK
CAH
:Nv:
YMV
eGE
YMa
QL@Nl
TJi
XKP
LMZIO
XMU
J^v(
?NALr
dXW
L>:
?MD
VJa
YZ:Na
:RQOk
ALecs
DW:MCLv#
:RTMf
Ua:Ia
SKA
jEM
EO:KMOp
?J]V:Sb
WMW
A=K
NL=N[
dMZ
LJWMA[f
<Gv<
IePLOLr
<FN
OW:Pp
XLL
UKGKE
@?F
OS:Kc
aR:PIJQ
ZMk
:LHLm
TLq
]M@LM
NMv%
=:M
OR:Rk
iMV
QF5
^H[
BCN
:RNM>L;Lq
QO:Lu
Mg]Mt
bKd
@WfMf
B8M(
??K
SL:HA
^Mv)
??H
GLVfm
]XFH?
>KKFL
H_fco
@@S
WMm
RM:GAGE
YGU
EMv7
BQB
]JY
7:P*
LJJGO
db:JQLv#
::T
LLAMNLv(
h_:KZ
>]
WMs
XZ:Km
ZR:Th
HEC
eJi
;LJLr
NR8T:U]
:RYLn
hM^
?L9Mv<
ULeLc
Mfv:
AMVKv)
SMUHG
MMV
;Kp
^b:H[
ZKZ
G8U
HMKXq
:TUX:OILv!
L]:Ir
OB;
JMp
^JS
QH<GG
Vdv;
NMMW:Kh
9f
SJd
<IVb:K^
<b
]MN
[Lp
eb:LELW
;@M
:?Q
gMb
?T:LSS:OAVh
iGJ
NO:ISX:Oe
?KSR:O@U^
N?@
LKi
VL:Mn
BLN^9IPLv)
AQD
IM9Mg
aMN
bMc
OM?JP
?C4
[GP
:Rv/
H?Y
B:O+
=DW
>CJ
I[HLm
:NPMm
@ICLW
UIK
?HI
>CJ
CW:N^FN
[M9Ll
WQ:KRLW
:A7
:g
v&GP
A9c
HNv;
COQ
@:P
BR:Mm
:OPLGY]
NAD
BKvA
9LTN@K^
H[p
DM@
EMv7
BMMLj
>Lv=
FAM
W8H)
]Mh
D8D)
;LA
OMv#
LK]
KY9KSKv!
EW:JTKu
IHM[:KX
>UD
AIv4
GMv5
>>G
_L_
?Y
RLb
YR:Jg
ES@
YYh
;?L
:OdJl
9Kv&
LKA
CLBHJ
cGO
YMCGG
PQ
XLd
B^
]N]
_Kv&
>EG
CLQZ:Kj
>@K
KMn
:TYJb
eJ?HK
RGI
FLCM:I8Lr
FKOMe
QQ:LAKo
@HC
<K[Ja
LJ<
=8V
ULm
I?D
RJGWX
iJ_
C:<*
Vb:Kv#
aHQ
_IX
[T:Ic
6:U+
:MQKY
ca:K_
ELk
YMb
HMv%
WIm
DZ
MU
TY:Kp
HFC
LS:LLLv!
ELTLg
gMd
AM>IFLS
gGH
SLd
EY
UL;P:Ns
^M^
DY:Kq
Zav2
FLa_:K^
Ub:JJ]:K^
GLfM:Mj
OMv4
=M9KEMNLv)
aL]
L^?T:J_
SQ:Qn
GMMN@Hb
kGR
M>D
[Kb
JU:Ij
@BG
Vb:ISY:Oe
GNv4
pc:IY
dJX
LH<GD
=E>
]FK
v#KY
eG[
@JRMd
?8]%
WGv.
HbaJg
DKp
aS:KV
gKD
UJ:IE
9K]Jj
@Q<
:MMQ:LKLv)
DO:KJGL
QJd
RLY
]Ma
HMUKl
]RP
dGH
QM;KINv1
?W
bWP
>Lv3
;8X(
<8@%
:8M%
XJ]
VGM
OMc
?DI
S9E
[W:Kg
VM?GL
cbi
BJA
cGN
]YS
cP:MJKv%
TLQ
YX:OX
BCH
iHL
LP:Kv#
Zb:KY
K9B
[GK
?EB
QMk
BU9Ku
ZJAKo
a[<LZ
:PeMU
TL@T:Qq
YM^
la:Ka
NJv/
98O&
DLv9
[Lg
sMU
IO?
MDX
YR:GI
Wc:Io
F9I
S@>
QR:RJ[:K^
XGG
FMNL8Lm
RY
bS:Kn
JU
sN]
EMv4
RV
Q_ZK]
Fs
PJDMl
NLRc9KEMd
=N@KCKAJV
QEJ
cMN
JMv!
YM9KIJ_
YMa
MgZMn
KO:Nl
RV:Q8KLKu
VLv%
dJ>IL
YO:MUGD
:=L
LEE
XIe
CMRGO
<9Q
hGA
kPLJI
DAM
:UZMv8
BKg
TMc
HMv4
A?F
CPB
=WB
AP>
>DI
FJ[Y:Kv*
WML
P]:IHS:Oe
TMY
[LH
iLb
QN
SR:Oe
SI:LOLv%
kJb
fV:GJ
YMK
OM;KX
LJc
eHJ
iNDW^
IK^
D:A
D]eJ]
cDC
F8K%
=IF
XM;KW
HMv#
VLa
LWb
ZMT
BMv!
:OvJ
AIG
;EU
]W:Qg`
export const HEADS = `
/ɪ/ 在這裡寫 e
er 念 /ər/
tion 念 /ʃən/
字尾 e 不發音，前面的 a 念 /eɪ/
/ə/ 在這裡寫 i
ea 念 /iː/
字尾 e 不發音，前面的 i 念 /aɪ/
/ə/ 在這裡寫 a
/ə/ 在這裡寫 o
/ə/ 在這裡寫 e
c 在 e 前面念 /s/
ee 念 /iː/
o 念 /oʊ/
ai 念 /eɪ/
or 念 /ər/
ck 念 /k/
ar 念 /ɑːr/
a 念 /eɪ/
or 念 /ɔːr/
字尾 e 不發音，前面的 o 念 /oʊ/
se 念 /s/
/ə/ 在這裡寫 u
al 念 /əl/
o 念 /ɔː/
ea 念 /e/
ow 念 /oʊ/
er 念 /ɜːr/
i 念 /aɪ/
o 念 /ʌ/
oo 念 /uː/
r 要寫兩次，只念一次
ay 念 /eɪ/
e 念 /iː/
igh 念 /aɪ/
字尾寫兩個 l
字尾寫兩個 s
are 念 /er/
ou 念 /aʊ/
le 念 /əl/
ur 念 /ɜːr/
y 念 /aɪ/
ir 念 /ɜːr/
a 念 /ɔː/
ant 念 /ənt/
en 念 /ən/
ence 念 /əns/
ire 念 /aɪər/
ance 念 /əns/
on 念 /ən/
ow 念 /aʊ/
s 要寫兩次，只念一次
ture 念 /tʃər/
age 念 /ɪdʒ/
ch 念 /k/
ent 念 /ənt/
oa 念 /oʊ/
ous 念 /əs/
u 念 /uː/
y 念 /i/
ate 念 /ət/
ce 念 /s/
ear 念 /ɪr/
oi 念 /ɔɪ/
ore 念 /ɔːr/
x 念 /ks/
ze 念 /z/
字尾 e 不發音，前面的 u 念 /juː/
air 念 /er/
ar 念 /ər/
ie 念 /iː/
ph 念 /f/
字尾 e 不發音，前面的 u 念 /uː/
an 念 /ən/
c 在 i 前面念 /s/
e 念 /i/
el 念 /əl/
a 念 /e/
a 念 /ɑː/
oy 念 /ɔɪ/
wh 念 /w/
字尾 e 不發音，前面的 e 念 /iː/
au 念 /ɔː/
cial 念 /ʃəl/
ear 念 /ɜːr/
oo 念 /ʊ/
or 念 /ɜːr/
ou 念 /ʌ/
ssion 念 /ʃən/
t 要寫兩次，只念一次
/ə/ 寫 a，t 要寫兩次
ar 念 /ɔːr/
er 念 /er/
gn 念 /n/，g 不發音
ive 念 /ɪv/
sion 念 /ʒən/
tch 念 /tʃ/
u 念 /juː/
u 念 /ʊ/
ur 念 /ər/
x 後面還要寫 c
y 念 /ɪ/
字尾寫 ise，不是 ize
/ə/ 寫 u，p 要寫兩次
aw 念 /ɔː/
e 不發音，前面的 i 念 /aɪ/
eer 念 /ɪr/
ew 念 /uː/
g 在 i 前面念 /dʒ/
gu 念 /ɡ/，u 不發音
i 念 /i/
ine 念 /ɪn/
kn 念 /n/，k 不發音
o 念 /uː/
our 念 /ɔːr/
our 念 /ɜːr/
sc 念 /s/，c 不發音
sion 念 /ʃən/
tial 念 /ʃəl/
字尾 e 不發音，前面的 o 念 /uː/
英文字很少以 v 結尾，所以加 e
ar 念 /er/
d 在 u 前面念 /dʒ/
e 念 /ɪ/
h 不發音，但要寫
ice 念 /ɪs/
ie 念 /aɪ/
l 要寫兩次，只念一次
n 要寫兩次，只念一次
ome 念 /ʌm/
ou 念 /uː/
ss 念 /ʃ/
sure 念 /ʒər/
ue 念 /juː/
ui 念 /uː/
wr 念 /r/，w 不發音
/ə/ 寫 a，c 要寫兩次
/ə/ 寫 o，l 要寫兩次
dge 念 /dʒ/
e 不發音，前面的 a 念 /eɪ/
ea 念 /eɪ/
ear 念 /er/
ei 念 /iː/
eigh 念 /eɪ/
ere 念 /ɪr/
g 在 e 前面念 /dʒ/
ge 念 /dʒ/
gh 念 /f/
h 不發音
ie 念 /e/，先 i 再 e
iew 念 /juː/
il 念 /əl/
in 念 /ɪn/
ine 念 /iːn/
m 要寫兩次，只念一次
mn 念 /m/，n 不發音
oa 念 /ɔː/
oo 念 /ʌ/
oul 念 /ʊ/，l 不發音
our 念 /ʊr/
p 要寫兩次，只念一次
s 念 /ʃ/
s 念 /ʒ/
t 不發音
t 在 u 前面念 /tʃ/
ue 念 /uː/
ur 念 /ʊr/
一個 c，兩個 s
一個 f，兩個 s
字尾 e 不發音，前面的 y 念 /aɪ/
字尾寫兩個 f
順序是 n-g-t-h
/ə/ 寫 a，n 要寫兩次
/ə/ 寫 a，s 要寫兩次
/ə/ 寫 e，l 要寫兩次
/ə/ 寫 o，p 要寫兩次
/ɪ/ 在這裡寫 a
ai 念 /e/
al 念 /ɔː/，l 不發音
bt 念 /t/，b 不發音
c 後面寫 ei，念 /iː/
cc 念 /ks/，結尾兩個 s
cian 念 /ʃən/
cient 念 /ʃənt/
cqu 念 /kw/，c 不發音
d 不發音，但要寫
d 要寫兩次，只念一次
e 不發音，前面的 e 念 /iː/
e 不發音，前面的 o 念 /uː/
environ＋ment，n 不要漏
ere 念 /er/
ey 念 /i/
f 要寫兩次，只念一次
g 要寫兩次，只念一次
gion 念 /dʒən/
ie 念 /i/
ise 念 /ɪs/，e 不發音
mb 念 /m/，b 不發音
o 念 /wʌ/
oor 念 /ɔːr/
ou 念 /oʊ/
self 的複數是 selves
tain 念 /teɪn/
tion 在 s 後面念 /tʃən/
ui 念 /ɪ/，u 不發音
ure 念 /ər/
uy 念 /aɪ/
wh 念 /h/，w 不發音
x 念 /kʃ/
一個 c，兩個 m
一個 s，兩個 p
兩個 f，中間的 e 不要漏
兩個 m，ate 念 /ət/
兩個 p，一個 r
兩個 s，ci 念 /si/
前後都寫兩個 s
第二個 e 不發音，但要寫
/ə/ 在這裡寫 y
/ə/ 寫 a，f 要寫兩次
/ə/ 寫 a，l 要寫兩次
/ə/ 寫 e，f 要寫兩次
/ə/ 寫 o，m 要寫兩次
/ə/ 寫 o，n 要寫兩次
/ə/ 寫 u，f 要寫兩次
/ɪ/ 在這裡寫 y
/ɪ/ 寫 e，f 要寫兩次
accept 是接受，except 是除外
actual＋ly，有兩個 l
ac＋knowledge，k 不發音
add 是加，ad 是廣告
advice 是名詞，advise 是動詞
advise 是動詞，advice 是名詞
affect 是動詞，effect 是名詞
aigh 念 /eɪ/，gh 不發音
al 念 /æ/，l 不發音
al 念 /ɑː/，l 不發音
al＋though，ough 念 /oʊ/
ange 念 /eɪndʒ/
ange 念 /ɪndʒ/，e 不發音
any＋one，寫在一起
argue＋ment，e 要拿掉
assess＋ment，共四個 s
au 念 /æ/
au 念 /æ/，gh 念 /f/
au 念 /ə/，字尾是 rant
augh 念 /ɔː/，gh 不發音
basic＋ally，不是 ly
beside＋s，字尾有 s
be＋cause，au 念 /ɔː/
bile 念 /bəl/，e 不發音
break＋fast，ea 念 /e/
breath 是名詞，breathe 是動詞
breathe 是動詞，breath 是名詞
busy＋ness，y 改成 i
buy 是買，by 是「在旁邊、被」
c 不發音，cle 念 /əl/
c 在 y 前面念 /s/
c 念 /s/，字尾 e 不發音
careful＋ly，有兩個 l
cc 念 /ks/
cc 念 /ks/，後面兩個 e
cean 念 /ʃən/
cell 是細胞，sell 是賣
ci 念 /ʃi/，p 要寫兩次
cien 念 /ʃən/
cies 念 /ʃiːz/
cite 是引用，site 是地點
col＋league，gue 念 /ɡ/
commit＋ment，前面兩個 m
council 是議會，counsel 是忠告
counsel 是忠告，council 是議會
co＋operation，兩個 o 相連
desert 是沙漠，只有一個 s
develop＋ment，中間沒有 e
dg 念 /dʒ/
di 念 /dʒ/
dis＋ease，ea 念 /iː/
dramatic＋ally，不是 ly
e 不發音，前面的 o 念 /oʊ/
e 念 /ɪ/，t 要寫兩次
ea 念 /iːə/
eah 念 /eə/，h 不發音
eau 念 /juː/
eau 念 /juː/，結尾一個 l
ee 念 /i/
effect 是名詞，affect 是動詞
eign 念 /ən/，g 不發音
eir 念 /ɪr/，先 e 再 i
ence 念 /əns/，不是 ance
ensure 是確保，insure 是投保
eo 念 /iː/，o 不發音
eo 念 /ɪ/，o 不發音
equal＋ly，有兩個 l
event＋ual＋ly，有兩個 l
every＋body，寫在一起
every＋day，寫在一起
every＋one，寫在一起
every＋thing，寫在一起
every＋where，寫在一起
ew 念 /juː/
extra＋ordinary，寫在一起
ey 念 /eɪ/
ey 念 /iː/，不是 ee
final＋ly，有兩個 l
forth 是往前，fourth 是第四
full＋ly，只寫兩個 l
g 在 y 前面念 /dʒ/
general＋ly，有兩個 l
gious 念 /dʒəs/
govern＋ment，n 不要漏
gu 念 /ɡw/
guar 念 /ɡer/，u 不發音
gue 念 /ɡ/，ue 不發音
happy＋ness，y 改成 i
hear 是聽，here 是這裡
hear＋t，ear 念 /ɑːr/
here 是這裡，hear 是聽
hole 是洞，whole 是整個
how＋ever，寫在一起
i 念 /iː/
ice 念 /iːs/，e 不發音
ill＋ness，寫在一起
in 念 /ən/
initial＋ly，有兩個 l
insure 是投保，ensure 是確保
involve＋ment，e 要留著
ite 念 /ɪt/
judge＋ment，e 要拿掉
know＋ledge，k 不發音
latter 是後者，later 一個 t
laugh＋ter，gh 念 /f/
listen＋er，t 不發音
loose 兩個 o，lose 一個 o
lose 一個 o，loose 兩個 o
mail 是郵件，male 是男性
major＋ity，寫在一起
male 是男性，mail 是郵件
marry＋age，y 改成 i
may＋be，寫在一起
mean＋while，寫在一起
meat 是肉，meet 是見面
meet 是見面，meat 是肉
more＋over，寫在一起
m、t、e 都要寫兩次
natural＋ly，有兩個 l
never＋the＋less，寫在一起
ngue 念 /ŋ/，ue 不發音
normal＋ly，有兩個 l
now＋a＋days，字尾有 s
o 念 /oʊ/，字尾一個 l
o 念 /ʊ/，複數是 women
oar 念 /ɔːr/
oe 念 /uː/
ol 念 /oʊ/，l 不發音
oor 念 /ʊr/
op 念 /əp/，字尾沒有 e
ora 念 /rə/，o 不發音
original＋ly，有兩個 l
other＋wise，寫在一起
ou 念 /ɔː/，gh 念 /f/
ough 念 /oʊ/
ough 念 /uː/，gh 不發音
ough 念 /ɔː/，gh 不發音
owe 念 /oʊ/，e 不發音
peace 是和平，piece 是一片
pera 念 /prə/，e 不發音
personal＋ly，有兩個 l
piece 是一片，peace 是和平
plain 是樸素的，plane 是飛機
plane 是飛機，plain 是樸素的
pose 念 /pəs/，e 不發音
possess＋ion，共四個 s
potential＋ly，有兩個 l
principal 是主要的，字尾 al
principle 是原則，字尾 le
psy 念 /saɪ/，p 不發音
qu 念 /kw/
qu 念 /kw/，i 念 /aɪ/
que 念 /k/
que 念 /k/，ue 不發音
quiet 是安靜，quite 是相當
quite 是相當，quiet 是安靜
real＋ly，有兩個 l
role 是角色，roll 是滾動
roll 是滾動，role 是角色
root 是根，route 是路線
rough＋ly，gh 念 /f/
route 是路線，root 是根
s 不發音，is 念 /aɪ/
s 後面還要寫 c
sail 是航行，sale 是銷售
sale 是銷售，sail 是航行
sea 是海，see 是看
see 是看，sea 是海
shame＋d，ed 念 /d/
shion 念 /ʃən/，不是 tion
sight 是視力，site 是地點
site 是地點，sight 是視力
some＋body，寫在一起
some＋how，寫在一起
some＋one，寫在一起
some＋thing，寫在一起
some＋times，字尾有 s
some＋what，寫在一起
some＋where，寫在一起
son 是兒子，sun 是太陽
specific＋ally，不是 ly
stair 是樓梯，stare 是盯著看
stare 是盯著看，stair 是樓梯
steal 是偷，steel 是鋼鐵
steel 是鋼鐵，steal 是偷
su 念 /sw/，字尾是 ade
successful＋ly，有兩個 l
success＋ful，結尾一個 l
sun 是太陽，son 是兒子
sure＋ly，s 念 /ʃ/
sw 念 /s/，w 不發音
t 不發音，但要寫
tail 是尾巴，tale 是故事
tain 念 /tən/
tale 是故事，tail 是尾巴
than 用來比較，then 是然後
then 是然後，than 用來比較
there＋fore，字尾有 e
thes 念 /ðz/，e 不發音
the＋y，ey 念 /eɪ/
through＋out，gh 不發音
tient 念 /ʃənt/
tion 在這裡念 /ʒən/
too 是「也、太」，有兩個 o
total＋ly，有兩個 l
to＋ward，寫在一起
trail 是小路，trial 是審判
trait 念 /trət/，有 ai
trial 是審判，trail 是小路
true＋ly，e 要拿掉
ture 念 /tʃɜːr/
typical＋ly，有兩個 l
u 念 /e/，只有一個 r
u 念 /ɪ/
under＋stand，寫在一起
ure 念 /jər/
ure 念 /jʊr/
usual＋ly，有兩個 l
ute 念 /ɪt/，e 不發音
wander 是閒逛，wonder 是想知道
weak 是虛弱，week 是星期
wear 是穿，where 是哪裡
weather 是天氣，whether 是「是否」
week 是星期，weak 是虛弱
weigh 是稱重，way 是路
wel＋come，只有一個 l
wh 念 /w/，a 念 /ʌ/
what＋ever，寫在一起
when＋ever，寫在一起
where＋ever，共用一個 e
whether 是「是否」，weather 是天氣
with＋draw，寫在一起
with＋in，寫在一起
with＋out，寫在一起
wonder 是想知道，wander 是閒逛
x 在這裡念 /z/
x 後面寫 c，結尾兩個 s
x 念 /kʃ/，字尾是 ious
your＋self，寫在一起
一個 m，兩個 r
一個 m，兩個 s
三個字母 e-y-e，念 /aɪ/
中間只有一個 r
中間寫 a，不是 e
中間寫 i，不是 a
中間有 g：rec-og-nize
中間的 a 不要漏
中間的 er 念得輕，要寫
先 o 再 r：f-o-r-m
先 r 再 o：f-r-o-m
先 u 再 a，age 念 /ɪdʒ/
先兩個 l，最後一個 l
先寫 r 再寫 on，念 /ərn/
兩個 c，一個 p
兩個 c，一個 r
兩個 c，一個 s
兩個 c，兩個 m
兩個 c，結尾是 ally
兩個 d，兩個 s
兩個 f，cial 念 /ʃəl/
兩個 f，ice 念 /ɪs/
兩個 g，兩個 s
兩個 m，一個 t
兩個 m，兩個 s
兩個 n，字尾是 nel
兩個 o，過去式 chose 一個
兩個 p，ear 念 /ɪr/
兩個 p，一個 s
兩個 r 都要寫：li-brar-y
兩個 r，兩個 s
前面一個 l，字尾兩個 l
字尾只有一個 l
字尾寫 cise，不是 size
字尾寫兩個 d
字尾寫兩個 g
字尾是 ette，念 /et/
拼法像 weight，念 /aɪ/
拼法是 secret＋ary
第一個 e 不發音，但要寫
第二個 o 不發音，但要寫`
export const WHYS = `!Ehe we
!!
!Asome other
#<do who
!6major able
!!
#C
!!
#Mgroup route
!Eshe be
!7or nor
(k
!!
!!
!Eshe be
!<off long
!!
!!
!@find child
#<who into
!!
!!
!Ebe he
!!
)B
!Mtry why
!Gstill all
!7for nor
!Dpay play
!1also no
!1go no
!Ocall small
!!
%8once
#kcould
!,
!!
!vwhere what
%0where
#;knock
!fbefore bore
!!
%A
!+
!vwhere which
!!
!(
!+
(I
)+
!!
!Acome other
!Anothing come
!Jshout house
!{look book
&;
!dhear near
!(
!1also ago
!Gcall tell
%l
#&era therapy
!!
!Asome from
#kshould
!|word world
!i
(g
!Vhow allow
(h
!1go no
#<do who
!1over go
!{book cook
!twatch quality
#C
!Ngirl firm
#6crew
!Dtoday may
!@kind mind
!1go so
!smany primary
!%other never
!Dsay pay
!vwhat when
!!
!1host post
#kwould
!0speed indeed
!!
!Flight night
!Vnow allow
!4black check
!*clean leave
!Qopen happen
!Dsay pay
&U
!sany primary
!!
!!
!@find wild
!Gstill call
(>
!Oall small
!fmore store
!,
()
!Vtown how
!>know follow
!+
!!
!(
!/
!<wrong strong
!0green screen
!0see agree
(o
!Gwill small
!.
#Rwrong
!(
!!
#Wbreak
!Mby why
!*each speak
!%after over
!1only also
!>show low
!5start art
!ejoint voice
!Kpeople able
!!
!!
&p
!5part art
%!walk
(Q
#-full pull
!Amother nothing
#Lincome
)a
!}young enough
!1hold cold
!*reach teach
!Zscheme stomach
!(
!Fright might
%E
#wstaff stuff
!gtext box
!!
#C
!vwhere white
!vwhere why
!|work word
)(
!Dway may
!Fright fight
!!
!8
!%under ever
!n
#=source pour
!9case base
!7sort short
#Myou route
!(
&y
!,
!{look cook
!)
!0need week
!!
#~said
!@find mind
!0sleep deep
&S
#0physical symbol
!%order after
%=
#srural jury
!Dsay pay
!!
!!
!Oall call
!aearly story
!>know show
!#
!Pgiant
!cplace face
!!
!%over power
!Lburn occur
&D
!!
!zlearn earn
!!
!(
#B
%1journey valley
!!
&W
!qcreate maybe
!+
!(
!*lead each
#b
!Afrom other
!5charge party
%q
)2
!3record effort
!Qeven happen
!7or short
&N
!|world work
#Npressure
!#
!Dsay play
%>guilty
!1old cold
#Hoffice
#~again
!lachieve field
!Uperson action
((although
!!
!Aabove come
!9house case
!!
!!
!#
!,
!Kable table
!Qeven open
!<often office
!}enough country
!8
!1over only
!*read deal
%r
(z
!!
!5car bar
!-
#ahonest
!_truth duty
!/
!8
!Ehe we
!<on long
!Hpass class
!Btoo school
)X
!*each mean
)A
!!
!=dead instead
!5far bar
!zearn early
!rtravel model
!?term serve
&9
%8one
!%over order
#_laugh
!!
!p
!Fright might
!6paper table
#2
)/
!+
![parent
!+
(=
%_
#nsugar insurance
!?person serve
!*east each
!(
!>know show
!*weak peak
)1
!/
!!
#plisten
!2main gain
!W
%U
!%over under
#c
!-
!%order after
!/
#Darea various
!5regard card
!5large start
!1over only
&x
!=head death
!?term serve
!!
&h
!<on long
!1post host
#Pvalue argue
!!
%A
!!
!(
!Ishare aware
!#
&6
!7short report
!%over after
!smany anyway
!xpause clause
!Ocall all
!*meal reveal
!Oalso all
!!
!Vhow now
!Btoo room
!twant father
!(
)?
!:
!!
!Vnow how
!!
!!
!/
!>know show
!Aother of
!Lburn occur
!Anothing another
%!talk
!%under over
!@find kind
#Pargue rescue
)M
!3color major
!Dway may
!7or order
!!
)@
!Fnight right
&~
!%over under
!!
!Icare compare
&1
(b
!!
({failure
#!
!p
)C
!#
!Hpass across
&*
!Vdown now
%]
(~
!Btoo room
#Wgreat
!dyear hear
!Xfeature
#Yreceive
!1so no
!?refer serve
!2train gain
!!
!Afrom of
!!
!3major factor
#C
!*each teach
!yspecial
#Fbegin enjoy
#t
!8
!-
!qmaybe area
!+
!<wrong strong
#v
!Jaround ground
):
#,human future
!(
!;total local
!0see agree
%%
!1over go
(G
!)
!Lturn occur
!astudy many
!Sfire tire
!2main train
!;total local
)S
(q
!*dream each
!*leave each
#E
#-pull put
!4back stock
!9case house
!%after other
%W
!n
!Hless class
!/
!Gall still
!7sort sport
!,
#3draw raw
&B
!zearly learn
!%order after
!6able data
!&action
!dyear hear
!owoman urban
#,future human
#q
#woff stuff
!)
!!
!7or for
#%award reward
#S
!!
!3color labor
(P
!Alove of
#(campaign
!#
!ysocial
(R
!&nation
!C
)R
!twant watch
#*vision
!Kable people
!/
!kdollar sugar
!2train gain
#Ilie tie
#Xwear tear
!!
!+
!!
!2failure wait
!yspecial
!<long wrong
!+
!Nfirst firm
&m
!)
!9case house
!kforward sugar
(?
!epoint choice
!:
!*increase each
!2email fail
%E
!&mention
!=head death
!*treat seat
!!
#rissue due
!mphoto phase
%;
#3law raw
!vwhere which
!(
#Hoffice
!rlevel travel
!2train claim
!-
!Acome from
!2main train
%9floor
!+
!@find kind
!-
(M
!]coach goal
!*each speak
!!
!5large part
&H
#(campaign
!2aim wait
!&action
!rlevel model
!#
!=head breath
!/
!,
#B
!Xfuture
!uenjoy employ
!5hard card
!6able major
#m
!}enough young
!!
!(
!twant father
!!
!Jsound pound
!3record color
!]load boat
#S
!!
!!
(i
)%
!!
!!
!!
!:
!:
#Opleasure
!Gwill small
!?term person
#4
!/
!&option
!!
!*each reach
!lyield believe
!.
!jhair pair
!#
!(
!!
#6crew newly
!kforward sugar
!8
!/
!:
!(
!/
!=head dead
!hsize recognize
(}
!6paper table
!Kpeople little
)K
!Tbalance
!conce force
%T
!.
!Zschool scheme
!&action
!evoice point
!(
!Ureason person
!Xfuture
!1over go
!#
#Fbegin before
!!
#poften
#rissue true
#Rwrite
!{look good
!3color major
!&nation
!:
!4black back
!w
#Idie tie
!4back black
!/
!-
!Jaround sound
!;total local
!C
(m
![moment
!:
!Rscience
!#
!)
!Fright might
!*reader mean
!+
!0meet need
!%after other
!!
!ksimilar sugar
!+
!7short sort
!Icare share
!Hless across
!9house case
!echoice join
(/
!!
#2
!Mwhy by
!!
!Stire hire
!Icare share
#=source pour
&Y
!fmore before
&}
&c
%g
!5farm car
&T
#=course pour
!uboy enjoy
!Yimage
!aany early
!!
!Nfirst girl
%z
!Kable people
!!
!4back pick
&7
#1
!*each speak
!3color major
&0
!/
%Z
!!
!/
!(
)L
!yspecial
!Hpass class
!5start part
#(design
!bclimate
!xcause clause
&A
!3color major
!(
!C
#g
!!
!-
!5mark dark
!#
&G
!+
#}
!&action
%<maintain
#Hoffice
)3
!Xfuture
!Xfuture
!&action
!Mtry by
!#
!!
!2train wait
!|world word
!Hclass pass
),
#t
%4religion
!>know follow
%J
!Rscience
!#
!^famous
#+watch match
!!
!Gall call
##
(U
!Ktable able
!Eeven be
!Yimage
!4back check
!Yimage
!Zschool
!!
!!
!#
!0need speed
!@child idea
!-
!!
%@buy
!&action
!Dsay away
!Ymanage
!hrealize amaze
!3color major
!&action
#:imagine
!6major able
!&action
!2detail email
%/
!&action
!!
!Dmay day
#g
!%over after
)G
!8
!Pimportant
!!
!Ocall all
%5movie
!)
%&
)8
!3color major
!dyear hear
!4back pick
#cinterview
!#
!/
)>
!>show follow
(2
!#
!2train main
!0agree see
!#
#Pvalue rescue
&z
!)
!5park dark
!Lturn occur
#fmagazine
!lbelieve field
!.
#B
!/
!*mean leave
%9door
#woff staff
!+
%c
!-
%K
!#
!)
!1most both
!!
!>know show
%5series
!3color major
!~session
!C
#^age range
!&option
!dyear hear
#V
!!
!+
!/
!Yimage
!=head death
!C
!+
!+
!0week need
!)
#,human future
!5hard regard
!;total local
!4back lack
#creview
!0see free
!9case house
!gsex box
!-
!)
!kdollar sugar
!.
&4
!dyear clear
!2claim train
!#
!^various
!#
!0see free
#-full put
!!
!oisland woman
%&
%.
!*eat seat
!)
!<across on
!Gstill call
!%pattern order
#Nissue assure
!!
!*each mean
)7
#2
!Ymanage
!|world work
#.surprise
!Hpass less
!(
##
!Anothing mother
!Qmoment parent
!fmore before
!hsize realize
!!
!qarea maybe
!0keep deep
!!
%6
#Ainitial
&K
!}young enough
!&nation
!}young enough
!+
!Ktable able
!5car far
%2
!.
!0keep sleep
#/
!*mean each
!!
!cface force
!Gtell still
!5car far
!|word world
&L
!&nation
#+watch catch
!,
!*eat beat
!>show grow
!!
!;local total
!]road coal
%H
#rtrue issue
!)
!&action
!gtax fix
!i
!Ymanage
!Tbalance
#v
!?per term
!1hold old
#-put full
#%war award
!n
!6able data
(^
!!
%#debt
!.
&<
!8
!Revidence
%d
!,
!Mtry by
!Qmoment parent
#!
!&action
!!
!^serious
!dyear hear
!Gcall well
!zlearn early
)<
!/
#5peer beer
!smany anyone
!0need week
!<long often
!<offer often
(l
!epoint soil
!Hpass less
!!
#8guide
!!
!-
#=course pour
#?scene
&-
!Tinstance
!Yimage
!6paper table
!3color major
!6able major
#>journey
!jair pair
&k
!%after other
!#
)Y
!9case base
%h
#Lbecome
!%over under
!Ebe he
!5park mark
#:examine
!Dsay pay
!zlearn early
%i
!1most host
#6crew newly
!+
!_student truth
!4back black
&?
!0see free
!%under power
#u
!+
!(
!-
!0between see
!<long strong
!!
!2wait train
!!
!!
!%after other
!=head instead
!Bsoon too
!?per term
!#
!W
!&action
!)
!.
!2train main
(j
!0between green
!4back black
!cplace since
%-
!Ebe he
!)
!-
!%after other
!4back black
!*team mean
!7for or
!)
!)
!Qeven open
#J
!Qeven happen
!gtax sex
!=dead instead
!<loss off
&2
#Zneighbor
!Eshe really
!1most both
#*decision
!6paper table
(N
!Jsound round
#fmachine
!(
(H
%F
)*
!+
!&nation
![parent
!,
!/
#Uedge bridge
!%over order
%,
!&action
!)
&aopposite
!:
!9house case
!.
#y
!:
!#
%C
&Fthey
&j
!4back black
(8quite quality
!!
!!
!Aof some
%aarrange
&+judgment
!^serious
#jflood
!bprivate
!4back stock
#%warn award
!Jamount about
#?science
#Rwrong
!!
!#
!(
!+
!gtax sex
!#
%S
!C
!;local total
!,
!*eat seat
!mphoto phase
!amany early
&r
!Icare share
%X
!Kable people
!Hclass across
(t
!Hless class
!6paper table
!)
!gtax fix
!gnext expect
!gnext mix
!+
!)
!=head death
#B
!Usecond person
!#
(%
!Kable people
!,
#)active
!jair hair
#)active
!Klittle able
!gbox mix
!#
!qarea maybe
!&action
!sany many
)&
#T
!7perform for
(6
%[
!*deal reveal
!Fright might
!!
!Amoney from
!!
!-
!>low grow
!jair hair
!&nation
!)
!5arm large
#T
!!
!,
!!
!,
#l
!,
!Ishare care
!jair chair
!!
#!
!*leave least
!}young touch
!!
!-
!Revidence
!!
!Hless press
!_student duty
!1over go
#:imagine
!Dway may
!0need indeed
!)
!Mby try
!Dday say
!%over order
!#
!Fright might
!Ocall fall
!!
#,human music
!#
#K
!>grow know
!ksimilar sugar
#0system mystery
!,
#Qfruit recruit
!;local social
!*deal meal
!Yimage
(,
!:
!+
!+
!(
!xcause pause
#%warm award
!_student truth
!3color major
!Mby try
!%under over
!_student duty
!!
!9case course
&>
!*eat treat
#/
!*leader each
!Tinstance
!Tbalance
#8guess
!!
#9period radio
!0need speed
!2main train
!3color major
!(
&:
!Mby try
!lbrief relief
!Bschool tool
!?term per
!(
!Jmouth house
!3color major
#}
)U
#/
#Ujudge bridge
!!
!xcause pause
!!
%?future
!2fail detail
!1only also
%3
#1
!#
!C
!#
!%under order
!;total local
&J
!!
(@
!qarea create
!mphone phase
!5partner car
!!
!Sfire hire
!Revidence
!Vhow down
!%over order
!!
!!
!!
!.
)_
!9case house
!4back stock
!{look book
!=head dead
!ksimilar sugar
!(
!@child idea
!Ocall all
!Mtry why
!-
!Sfire hire
!7for or
!Nfirst girl
!3color major
!mphone physical
!i
!7report short
!?per term
!!
!/
(D
!7inform or
#Yreceive
!Gcall well
!+
!Fnight right
!!
#C
#Zweight
!4lack stock
(:unique
%2
%.
!Bschool cool
!.
!:
!8
!qarea maybe
!2train gain
(ybusiness
!W
!2main train
!Hless class
#K
!i
!2train main
!Zschool
!*each leave
#!
!,
!+
(ecertain
!(
!+
&l
!4back lack
!*deal appeal
&!
!!
!*eat treat
!Eshe even
!~session
!!
%-
!>know low
(1
!ysocial
!6major able
!_student truth
#x
%P
#.natural
!C
!w
!Dway may
!bprivate
!lchief relief
!Nfirst girl
!Ureason second
!&nation
%{
!%under over
!.
%G
!rlevel model
#,music human
!Lturn further
!!
#Apotential
#Omeasure
%=
!;local social
!%after other
!1old only
!zlearn early
!!
#Ainitial
!Sfire tire
!8
![student
!#
!!
!!
!*reach teach
##
#]
!Vhow now
!Vnow down
!@find kind
#!
!]coat road
!2afraid wait
!!
#+watch catch
!/
!!
!#
#V
#5career peer
(<
#nsure sugar
!Lturn occur
!+
#x
!)
!4back black
(T
!#
)O
!^serious
!!
!=head death
!,
!1most post
!%over after
!!
#i
!Sfire hire
!!
);
!!
!;total local
!Bschool tool
!Kable example
!,
!!
!5start far
#%reward war
!]approach road
#&very era
!&option
!(
!8
!W
!=head ready
%wsuccess
!W
!.
!#
!2aid train
#)positive
!n
&M
!/
!csince face
#Darea parent
%/
(_
!=head already
!>show follow
!i
!&action
!!
!0need indeed
!Oall water
!3color major
!!
!(
%0there
)T
!8
!!
!Lturn occur
!3color major
&,
!cface once
!(
)[
!/
!4back pick
!3color major
#ovisual measure
%v
!4back lack
!Oall fall
!+
!,
!!
!Xfuture
!Eshe be
!Mtry why
&5committee
(p
!Ebe he
!3color major
!-
!&nation
!dhear year
!-
&q
#<do who
!;local total
#|
!!
#G
#?scene
(C
!@find kind
!<along wrong
!(
!Fright might
(K
!6able data
%7climb
!5start part
!^serious
!9house course
!Lturn occur
&%
!3color major
&v
(L
!%number over
!!
!#
!Mtry by
#8guide
!smany anything
!Btoo soon
!8
%7bomb
%j
!Rscience
!%order after
!2wait train
!Jsouth about
!epoint voice
!%ever order
!!
!Ishare care
)H
!ksimilar sugar
!fmore before
!#
!jair hair
#dcouncil evil
!1both over
!Qopen even
(-
!1hold old
!-
!]road goal
!lbrief chief
!Btoo school
!Zschool scheme
!@find kind
!C
!!
!Ureason person
#+watch catch
%*
!bprivate
!jair chair
!{good book
!p
#_enough
#Xwear bear
!,
!p
!7for or
!(
%e
&{
(*
!!
!0see free
!Oall call
!&nation
!(
!_truth solution
!%after other
!gtax fix
#l
![moment
%L
#3draw awful
!:
!!
!&nation
!Revidence
#9medium period
!2train main
!%under power
!C
!C
%I
#7
!W
!;total local
!%after other
!.
!fmore before
!*reader each
&#
!(
#t
!Fmight light
!(
!>low own
!!
!Sfire tire
&V
#Ilie die
!?term person
!2main gain
!,
!!
!=head health
#*decision
!.
!hrealize size
!/
!Nfirst girl
!#
!rlevel model
(A
!-
!9case house
!rlevel model
!)
%C
!!
#0system physical
!!
#b
![moment
#*decision
!/
!aany many
!7report sort
!Sfire tire
!<offer long
#Ujudge edge
!Ureason second
#E
!!
!7order form
!!
!)
!9case base
!/
(5
!%other never
)=
!~mission
!(
&t
!#
!Eshe really
!&option
#^stage age
!!
!!
!!
!Tbalance
!*speak each
&P
!Gtell all
!w
&b
)Zadd
#B
!]road goal
!)
!#
!mphone photo
!5car hard
!)
!Zschool scheme
!9case house
!Mtry why
!>show follow
%x
!)
!!
!%over after
!^various
!@child idea
!aonly very
)P
(;
%H
!:
!3color major
!;local social
!*sea each
!Afrom other
!<on off
!>show grow
#Mgroup route
!4back pick
!rlevel model
!&nation
!uenjoy boy
!.
%B
%:soul
%o
!*easily leave
!7sort short
!Kpeople able
%;
!0meet street
#:determine
!!
!1only also
!?term person
#>encourage
!&action
!lchief brief
%#doubt
#ahour
#Lbecome
!(
!,
!+
!;local social
!%order after
!!
#+watch catch
!Icare share
!Sfire hire
!@child idea
!Ishare aware
#Qfruit recruit
!6major able
#Qsuit recruit
#v
!.
&i
!C
!zlearn early
!)
!&action
!smany anyone
!;local social
!Pimportant
#*decision
!)
(V
!!
!amany only
!>show low
!Zschool scheme
!Xnature
!!
!Jaccount out
!*speak leave
!owoman human
!&action
!dyear hear
%D
!Jabout without
!5hard card
!Pimportant
!Pimportant
!Gwill all
!,
!&nation
!Revidence
!Eeven really
&|
(a
#8guess
!!
(S
!Hpass less
!&action
!epoint voice
!w
!1roll only
)#
!2train raise
!&option
!?observe per
!2paint fail
!fmore before
!~session
(O
!8
#Zweight
!W
#Hoffice
!mphone photo
!!
!!
!;local social
%4region
!uenjoy boy
!#
&d
!(
!!
(Y
!-
!gbox mix
!!
!Eshe really
!Nfirst girl
!:
%O
##
!4back stock
!~session
!6paper table
!8
!Mby try
#hdamn
!#
!8
!;social total
%k
!%under ever
%)
!]road goal
!Gcall still
!4back black
!9case house
!Kpeople table
!lfield believe
!,
!)
!Jhouse out
!+
%m
!Pimportant
!.
!5start part
##
!Gcall well
&C
%Y
!9case sense
%V
#%award war
!*least each
!!
!,
!1over go
&n
!Lturn occur
!i
#?scene
!(
!Revidence
!Uperson reason
!5park dark
%u
#u
!Ishare care
!&action
!Asome come
#!
!!
#4
!:
!7or order
!(
&=
!8
!+
!!
!-
!<on offer
!!
#Dparent area
!^famous
!0meet street
![parent
!#
#.natural
!Ocall small
!Lturn occur
!.
!ejoint voice
!!
![present
!Gsmall call
!3color major
!)
!+
!mphone photo
!-
!6able paper
#[here severe
!-
!)
!:
!!
#G
!/
!-
%F
!p
!@idea find
!!
!!
!,
%(musician
!astudy every
#;know
!0need indeed
!,
!:
!Mby try
%n
!-
!;local total
!(
!twant father
!)
(u
!@child find
!>know show
!!
!!
!fbefore more
!#
!jhair pair
!!
!;local social
!Revidence
!8
!rlevel model
!+
!ejoin choice
!hsize realize
!:
%N
!9course house
!%after never
!,
!5party large
!.
!&action
!Dway may
!!
!(
(E
%D
!<across loss
#z
!0need week
!w
!Yimage
!&action
&I
!.
!Zschool scheme
!]boat road
!,
!4black back
!4back black
!!
!6table able
&o
!/
!)
!?observe term
#ousually visual
!#
!W
!!
!&position
!jair hair
!9house course
!C
!,
!!
#ibroadcast
%:shoulder
!,
!*eat seat
#Apotential
!#
!cplace price
!Jabout cloud
!?per term
!&action
&Olanguage
#Ainitial
!Mtry why
#.surprise
!+
!,
(.
!=head health
!8
!bprivate
)I
!Fright might
!%order after
!bprivate
!Nfirst girl
#/
!6able paper
!!
#K
!#
!Vdown town
%p
!9case house
!5artist large
#K
!owoman human
!i
!}young enough
#-full input
&3beautiful
!W
!Oall small
!(
!9house case
!.
#m
!qarea maybe
)F
!+
%Q
!(
!4back black
!?observe per
!!
!!
&Z
#>encourage
%,
#4
![moment
(#
!,
!3effort record
!Uperson action
#[here mere
!w
!!
!>show grow
!!
!4back black
#Freport event
!)
!.
!p
!&nation
!!
%<contain
!Revidence
(0
#5career
#sduring jury
%^
!,
!)
!Revidence
!aearly story
%)ancient
!-
!Fnight right
!Gstill call
%6
!*mean clean
!,
!%over under
#V
#Yeither
!+
!i
#{
!+
!_student duty
!uboy enjoy
!0feel need
!!
!)
#emargin
!.
!owoman human
!twatch want
!(
#E
!uboy enjoy
!xcause pause
#G
!3color major
!!
!7form order
!4back pick
!lfield piece
!.
!Broot room
#2
!hsize realize
(w
#5career beer
#@tension
!!
%*
&e
!0see free
!-
!p
!Tbalance
!Broom too
!Sfire tire
#)native
!&option
!bprivate
!Btoo school
!eoil join
!5start part
!Dsay way
!!
!Broom soon
!&action
!6able paper
!i
!,
!mphone photo
!#
!%order after
!%under power
#ahour
!(
!2detail fail
!Sfire hire
#4
!Dsay pay
!&mention
!Fnight right
#;know
!|network word
!8
!#
!/
!!
!#
!!
#1
!%under water
(+
!3major color
!)
!7short sport
#+watch catch
!C
!-
!(
!*please each
#5career peer
!ysocial
#Npressure issue
!+
!Bfood too
!8
!4back check
!^famous
!:
#0system typical
!Ngirl first
#&very therapy
!Yimage
#@pension
!Kable people
!)
!^famous
#-output full
!-
!-
!)
!Fright might
!!
!Uperson reason
!Ishare care
#Qsuit fruit
!n
!!
!Jabout proud
([
!Sfire tire
!!
!cplace face
#6news newly
!.
#dcivil council
!Ocall also
#z
!fmore before
!7order or
!%over under
%%
#fmachine
!!
(X
!smany anyway
#Fbegin before
#2
!?expert term
!=ready head
!Eshe idea
!4back pick
!8
!+
(F
!%other under
!/
!=head health
!8
!3color major
!Mby try
!;total local
#?scene
!?term person
!Icare share
)-
!~session
%>build
#Idie tie
!!
!&action
!&section
!-
#=course
!0keep sleep
!6paper table
!Ngirl first
!#
!%order after
!!
!/
&s
!Qopen even
!9case house
&]
!C
!*team dream
!Icare share
)^
%G
!%modern over
#@pension
!Pimportant
%s
!Icare share
!amany study
&@
!,
#9medium period
!W
!*team dream
)0
#T
!7force report
!Lturn occur
#0system physical
!,
!Uperson common
%R
!7form or
(Z
!(
!7or reform
#Myou group
!&nation
!6able data
#(sign
!2main gain
!-
!:
!%after other
(r
!!
&g
#@pension
!=health head
#E
!!
#dcivil council
!5large far
!n
!Hclass pass
!&option
!&action
!Fhigh light
!!
!0need speed
&E
!Pimportant
!@find child
!!
!9case base
!8
!C
#3draw law
!8
%+
!qarea maybe
&w
!.
#.natural
!3color major
!-
!)
%J
!!
![moment
!#
!Lturn further
#;know
#Lbecome
!!
!!
!Tbalance
!<dog on
!Pimportant
!!
!&action
!Tbalance
#)active
!.
!Revidence
#nsure
!%over order
!5arm farm
!Ureason second
!!
!>know show
!!
!Btoo room
!&action
!Hpass less
!#
!/
!;local social
!)
!(
!Jout house
#@pension
![moment
!&option
!4back stock
%|efficient
!Nfirst girl
!,
!kforward sugar
!7short sport
)E
#iabroad
!%order every
!=head dead
!@find kind
(|secure
#jflood
#J
!twant watch
!!
(v
!lbelieve field
!,
!Lturn occur
!:
#jblood
!%order every
!6paper table
%~
#6news crew
)D
#]
!3color major
!Btoo root
!bprivate
!*each leave
#!
!Lturn occur
&)
!(
)J
!Icare prepare
!>know low
!%under power
!Tbalance
!!
!Ebe he
!hsize realize
!!
!mphone photo
!!
!i
!hsize realize
#<who do
!!
!#
!!
&_
#Omeasure
!&action
!)
!(
!!
!6able data
!#
!=death head
!*mean read
!-
!#
#g
#_enough
!!
!%over order
!*deal reveal
!n
!Vhow now
!Zschool scheme
!p
!#
!!
!3color major
!Pimportant
!!
!!
!Jcount house
#Rwrite
!)
!#
!hsize realize
!Kpeople able
!4back black
)4
!:
!9house case
!@child find
!9house case
!#
!6able paper
!Sfire tire
!bprivate
!Lturn occur
%(
!Tbalance
!Vnow allow
!Eeven she
!)
!)
)]
!)
!bprivate
!Pimportant
!owoman human
&[
#ousually unusual
!_student truth
!0between green
!!
!!
!)
!*each mean
!fmore before
!Qparent recent
!-
!,
!!
!!
!!
!5arm farm
!qarea create
!Xfuture
!Xnature
!Jround sound
#Pvalue argue
!Hclass pass
!Revidence
#)native
!/
&Q
!<dog on
!*team dream
!!
!rlevel model
!#
!Hclass pass
#eorigin
!*mean leave
#|
!#
!)
!-
!C
!8
!Icare share
!C
!!
!cface force
!_student truth
(x
&&
!Qopen even
!Ebe he
!3color major
!@find kind
!%after other
%I
)9
%1money journey
!]boat coat
!!
#Wbreak
!)
!#
!W
!-
!Ishare care
!-
!(
!=healthy head
!Zschool scheme
!/
#>encourage
!]goal road
#Opleasure
!-
(]
!Hpass class
!:
!Lturn occur
!#
%@guy
!;local total
!2detail fail
!)
(!
(c
!&action
!~session
#9period radio
)W
!!
!(
(B
!Nfirst shirt
#eorigin margin
!5start far
!#
#1
#S
!*speak deal
#y
!Oall small
!conce place
!,
!!
!!
)V
#J
!.
)N
!!
!7or report
#Darea parent
!Acover of
!/
!2wait main
!@child idea
!!
!%after other
!.
!<long off
!6paper able
!W
))
!:
!p
!)
!!
#b
#u
%M
(n
!Xfuture
!%after other
!!
#(design
!6able major
!7for report
%?nature
!8
#&very era
%b
!!
)Q
#7
!,
!]boat coat
!Fright might
!4back black
!3color record
#/
!Xfuture
!uboy employ
!Pimportant
!,
!dyear clear
!.
#q
#&very era
!+
!!
!Xfuture
!xcause pause
!Zscheme stomach
(7
&.
!(
!*each leave
!%over under
!)
!xbecause pause
!;local final
!6major able
%t
!.
!!
!1go so
!<on offer
!(
!!
!Broom soon
(d
(3
!,
!^serious
!Qeven open
!Broom too
(f
!-
!Tinstance
!.
!!
!Vhow now
#x
!vwhere what
!2paint raise
!1hold old
!!
!1so no
(4
!8
!#
!)
#^age range
!+
!9case base
(9
#(design
!!
!!
!w
!Gwill small
#hcolumn
!!
!3color major
!&action
!&action
!)
!+
!#
!8
!2detail fail
!%under over
#[here severe
!Ureason person
!(
!0see free
%3
!+
!&action
#8guide
!!
#9period radio
#7
#0system physical
&X
!vwhere which
!dhear year
#,music human
%}
!Bsoon too
!_consumer duty
!Hpass less
!jhair chair
!,
!Anothing another
#sduring rural
&(
!owoman human
!&action
!ejoin point
!.
!!
!!
!ysocial
!0meet street
&/
!&action
!4back stock
!mphone photo
!6major able
)b
!(
!!
!1also go
!,
#Npressure
!Icare share
!!
#l
!1go so
(W
!(
!+
!6paper table
!1only also
!Nfirst girl
!3color major
!Zschool scheme
!1most go
!Dway may
!Ureason second
!Pimportant
!)
)5
!)
!)
!@find kind
!#
!.
!,
!%under power
!<dog off
!^famous
!Qopen even
!!
#4
!.
#;know
!-
!n
%Banxious
!0need seem
).
!+
!%after other
!Ngirl firm
)6
!Xnature
!cforce place
#G
!&mention
%y
!.
#plisten
!owoman human
!&option
!?serve term
!&action
!-
!&action
!#
!%after other
#*decision
!C
#7
!;local social
#3law draw
!ksimilar sugar
#1
!!
!{look book
!Gall will
!!
!!
!Kpeople little
!/
!8
&R
#:examine
!W
!?per term
!4back pick
#J
!3color major
!3color major
!.
!(
!Yimage
!9case course
!C
!0keep sleep
!Acover come
!!
(s
!-
!n
#m
%+
!*each mean
!%over under
!)
!!
!!
!9house case
!Pimportant
!6danger major
!(
!2train main
#q
!hrealize size
!*cheap mean
!!
!)
!=weather health
!?serve term
#Xwear bear
!0see agree
!fmore before
!Acome from
#1
!Nfirst girl
#/
!Fhigh night
!owoman human
#&very era
!_student truth
!/
)!
!Sfire tire
![parent
!Ktable able
!Tbalance
!>show grow
!twant watch
!:
!&action
!:
!(
!2train main
!w
!7or for
&u
!?per term
#.natural
!Bschool cool
!<cost off
!+
#]
!i
!+
&8
!hsize realize
!(
(&
!Mtry why
!uenjoy boy
!-
!Lturn occur
!Dsay play
!5start far
%flaugh
#>journey
#7
!Qmoment parent
&f
!%under water
!)
!aearly many
!n
!2train wait
#hcolumn
!0week seek
##
!1only also
!!
!Jout house
!bprivate
!Fnight might
!aany study
#{
!%over order
&^
(J
!Jround sound
!Nfirst girl
!(`
export const VARIANTS = `analyze analyse apologize apologise behavior behaviour catalog catalogue center centre characterize characterise check cheque cigarette cigaret color colour connection connexion criticize criticise defense defence dialog dialogue disk disc draft draught emphasize emphasise favor favour favorite favourite fulfill fulfil gray grey harbor harbour hello hallo honor honour humor humour inquiry enquiry install instal judgment judgement labor labour license licence meter metre mom mum neighbor neighbour neighborhood neighbourhood offense offence organization organisation organize organise practice practise program programme realize realise recognize recognise reflection reflexion specialize specialise summarize summarise theater theatre tire tyre adviser advisor among amongst okay ok toward towards while whilst whilst while learned learnt smelled smelt`
