# Retrosheet event file errata

59 of 59 claims proved. 0 failed.

The claims below are checked against the pinned event archives using the pitch vocabulary and count rules from fourth-out. See the [reproduction instructions](README.md).

## MIA202309220 — 2023MIA.EVN:12939 (countFieldDisagreesWithPitches)

> Line 12939: `play,9,1,sancj003,32,BCBSBFFBS,K`

The count field records 3-2, but the 8 pitches before the last pitch produce a count of 4-2.

## OAK202304190 — 2023OAK.EVA:1989 (countFieldDisagreesWithPitches)

> Line 1989: `play,4,1,aguij001,32,.BSBBCFBB,W`

The count field records 3-2, but the 7 pitches before the last pitch produce a count of 4-2.

## ARI201908200 — 2019ARI.EVN:10210 (doubleSwitchSplitByPitches)

> Line 10137: `start,tapir001,"Raimel Tapia",0,1,9`
>
> Line 10138: `start,stort001,"Trevor Story",0,2,6`
>
> Line 10139: `start,arenn001,"Nolan Arenado",0,3,5`
>
> Line 10140: `start,murpd006,"Daniel Murphy",0,4,3`
>
> Line 10141: `start,desmi001,"Ian Desmond",0,5,7`
>
> Line 10142: `start,mcmar001,"Ryan McMahon",0,6,4`
>
> Line 10143: `start,dazay001,"Yonathan Daza",0,7,8`
>
> Line 10144: `start,woltt001,"Tony Wolters",0,8,2`
>
> Line 10145: `start,freek001,"Kyle Freeland",0,9,1`
>
> Line 10208: `play,6,1,ahmen001,00,,NP`
>
> Line 10209: `sub,hampg001,"Garrett Hampson",0,9,8`
>
> Line 10210: `play,6,1,ahmen001,20,BB,NP`
>
> Line 10211: `sub,shawb001,"Bryan Shaw",0,7,1`

The NP record adds 2 pitches between substitutions for fielding team 0. After hampg001 replaces freek001 in batting slot 9, position 1 has no player and position 8 has 2 players (dazay001, hampg001).

## PIT201904220 — 2019PIT.EVN:1657 (doubleSwitchSplitByPitches)

> Line 1550: `start,fraza001,"Adam Frazier",1,1,4`
>
> Line 1552: `start,polag001,"Gregory Polanco",1,3,9`
>
> Line 1553: `start,bellj005,"Josh Bell",1,4,3`
>
> Line 1554: `start,morac001,"Colin Moran",1,5,5`
>
> Line 1555: `start,reynb001,"Bryan Reynolds",1,6,8`
>
> Line 1556: `start,diaze005,"Elias Diaz",1,7,2`
>
> Line 1557: `start,tuckc001,"Cole Tucker",1,8,6`
>
> Line 1620: `sub,martj009,"Jason Martin",1,2,7`
>
> Line 1639: `sub,burdn001,"Nick Burdi",1,9,1`
>
> Line 1655: `play,8,0,dysoj001,00,,NP`
>
> Line 1656: `sub,shucj001,"J.B. Shuck",1,9,8`
>
> Line 1657: `play,8,0,dysoj001,20,BB,NP`
>
> Line 1658: `sub,lirif001,"Francisco Liriano",1,6,1`

The NP record adds 2 pitches between substitutions for fielding team 1. After shucj001 replaces burdn001 in batting slot 9, position 1 has no player and position 8 has 2 players (reynb001, shucj001).

## ANA201805030 — 2018ANA.EVA:2856 (pitchAfterPlateAppearanceEnded)

> Line 2856: `play,3,1,kinsi001,42,BCBS*BBF>S,K+CS2(24)/DP`

Pitch 6 was the fourth ball (count 4-2), ending the plate appearance. The string records 8 pitches, including 2 after that pitch.

## CHA201007100 — 2010CHA.EVA:6643 (pitchAfterPlateAppearanceEnded)

> Line 6643: `play,6,1,beckg001,32,CBFFBFBBFFX,7/F78D`

Pitch 8 was the fourth ball (count 4-2), ending the plate appearance. The string records 11 pitches, including 3 after that pitch.

## CHA201708080 — 2017CHA.EVA:7921 (pitchAfterPlateAppearanceEnded)

> Line 7921: `play,4,1,moncy001,32,BSSFBBBFFB,W`

Pitch 7 was the fourth ball (count 4-2), ending the plate appearance. The string records 10 pitches, including 3 after that pitch.

## CHA201807270 — 2018CHA.EVA:7681 (pitchAfterPlateAppearanceEnded)

> Line 7681: `play,8,0,gurrl001,42,BBSBCBFFFFFX,D8/L78S`

Pitch 6 was the fourth ball (count 4-2), ending the plate appearance. The string records 12 pitches, including 6 after that pitch.

## PHI201508240 — 2015PHI.EVN:9299 (pitchAfterPlateAppearanceEnded)

> Line 9299: `play,1,1,hernc005,42,CBFBFBBB,W`

Pitch 7 was the fourth ball (count 4-2), ending the plate appearance. The string records 8 pitches, including 1 after that pitch.

## SDN201209300 — 2012SDN.EVN:12868 (pitchAfterPlateAppearanceEnded)

> Line 12868: `play,4,1,venaw001,42,SBFBBBFX,7/F78D`

Pitch 6 was the fourth ball (count 4-2), ending the plate appearance. The string records 8 pitches, including 2 after that pitch.

## SEA201504210 — 2015SEA.EVA:1175 (pitchAfterPlateAppearanceEnded)

> Line 1175: `play,5,0,sprig001,42,FBSBBBS,K`

Pitch 6 was the fourth ball (count 4-2), ending the plate appearance. The string records 7 pitches, including 1 after that pitch.

## SLN201407230 — 2014SLN.EVN:8162 (pitchAfterPlateAppearanceEnded)

> Line 8162: `play,7,1,jay-j001,42,CBCBBBFC,K`

Pitch 6 was the fourth ball (count 4-2), ending the plate appearance. The string records 8 pitches, including 2 after that pitch.

## TBA201404220 — 2014TBA.EVA:1889 (pitchAfterPlateAppearanceEnded)

> Line 1889: `play,5,1,escoy001,42,BFBBN.CBC,K`

Pitch 6 was the fourth ball (count 4-2), ending the plate appearance. The string records 7 pitches, including 1 after that pitch.

## TBA201505230 — 2015TBA.EVA:3972 (pitchAfterPlateAppearanceEnded)

> Line 3972: `play,6,0,muncm001,41,BCBB.BB,W`

Pitch 5 was the fourth ball (count 4-1), ending the plate appearance. The string records 6 pitches, including 1 after that pitch.

## TEX201106250 — 2011TEX.EVA:5705 (pitchAfterPlateAppearanceEnded)

> Line 5705: `play,2,1,cruzn002,32,SBC*BBBFS,K`

Pitch 6 was the fourth ball (count 4-2), ending the plate appearance. The string records 8 pitches, including 2 after that pitch.

## TEX201905170 — 2019TEX.EVA:3286 (pitchAfterPlateAppearanceEnded)

> Line 3286: `play,8,1,forsl001,41,BBSBBX,8/F8RXD+`

Pitch 5 was the fourth ball (count 4-1), ending the plate appearance. The string records 6 pitches, including 1 after that pitch.

## WAS201405300 — 2014WAS.EVN:4591 (pitchAfterPlateAppearanceEnded)

> Line 4591: `play,6,1,ramow001,42,FBBFBFBB,W`

Pitch 7 was the fourth ball (count 4-2), ending the plate appearance. The string records 8 pitches, including 1 after that pitch.

## ANA201107210 — 2011ANA.EVA:7529 (pitchMarkersRewritten)

> Line 7528: `play,1,0,belta001,11,BC2>S,CS3(25).1-2`
>
> Line 7529: `play,1,0,belta001,12,BC>S.FS,K`

Within one plate appearance, the pitch letters `BCS` and `BCSFS` agree as a prefix. The dot-stripped strings are `BC2>S` and `BC>SFS`. They first differ at character 3 (`2` versus `>`), breaking the prefix.

## ANA201407080 — 2014ANA.EVA:7255 (pitchMarkersRewritten)

> Line 7252: `play,8,0,navad001,12,CSB*B,SB2`
>
> Line 7255: `play,8,0,navad001,22,CSBB.FX,S7/L78M.2-H`

Within one plate appearance, the pitch letters `CSBB` and `CSBBFX` agree as a prefix. The dot-stripped strings are `CSB*B` and `CSBBFX`. They first differ at character 4 (`*` versus `B`), breaking the prefix.

## ANA201506270 — 2015ANA.EVA:6085 (pitchMarkersRewritten)

> Line 6084: `play,9,0,ackld001,00,>B,DI.1-2`
>
> Line 6085: `play,9,0,ackld001,32,B.CBBFFB,W`

Within one plate appearance, the pitch letters `B` and `BCBBFFB` agree as a prefix. The dot-stripped strings are `>B` and `BCBBFFB`. They first differ at character 1 (`>` versus `B`), breaking the prefix.

## BAL201007220 — 2010BAL.EVA:7456 (pitchMarkersRewritten)

> Line 7454: `play,7,0,puntn001,10,B,NP`
>
> Line 7456: `play,7,0,puntn001,31,>B..BBCX,43/G34-.1-2`

Within one plate appearance, the pitch letters `B` and `BBBCX` agree as a prefix. The dot-stripped strings are `B` and `>BBBCX`. They first differ at character 1 (`B` versus `>`), breaking the prefix.

## CHA201205150 — 2012CHA.EVA:2898 (pitchLettersRewritten)

> Line 2896: `play,9,1,riosa002,31,NP,NP`
>
> Line 2898: `play,9,1,riosa002,31,BFBB.B,W`

Within one plate appearance, the pitch letters are `NP` and `BFBBB`. They first differ at letter 1 (`N` versus `B`), breaking the prefix.

## HOU201505130 — 2015HOU.EVA:2640 (pitchLettersRewritten)

> Line 2635: `play,8,0,mcgec001,01,F>S,CS2(24)/MREV`
>
> Line 2640: `play,8,0,mcgec001,12,F>C.BS,K`

Within one plate appearance, the pitch letters are `FS` and `FCBS`. They first differ at letter 2 (`S` versus `C`), breaking the prefix.

## KCA201405200 — 2014KCA.EVA:3439 (pitchMarkersRewritten)

> Line 3438: `play,9,0,beckg001,10,B1*>B,CS2(24)`
>
> Line 3439: `play,9,0,beckg001,32,B1>B.CFBX,8/F8RXD+`

Within one plate appearance, the pitch letters `BB` and `BBCFBX` agree as a prefix. The dot-stripped strings are `B1*>B` and `B1>BCFBX`. They first differ at character 3 (`*` versus `>`), breaking the prefix.

## KCA201608110 — 2016KCA.EVA:8783 (pitchLettersRewritten)

> Line 8780: `play,2,1,peres002,32,FBBBF,NP`
>
> Line 8783: `play,2,1,peres002,32,CFBBBF.H,HP`

Within one plate appearance, the pitch letters are `FBBBF` and `CFBBBFH`. They first differ at letter 1 (`F` versus `C`), breaking the prefix.

## LAN201704190 — 2017LAN.EVN:1504 (pitchLettersRewritten)

> Line 1501: `play,4,0,gonzc001,12,BCF,NP`
>
> Line 1502: `sub,cards001,"Stephen Cardullo",0,4,11`
>
> Line 1504: `play,4,0,cards001,12,BCS.X,53/G56`

Within one plate appearance, the pitch letters are `BCF` and `BCSX`. They first differ at letter 3 (`F` versus `S`), breaking the prefix.

## MIN201506090 — 2015MIN.EVA:4642 (pitchMarkersRewritten)

> Line 4639: `play,1,0,morak001,12,BCT*B,SB2`
>
> Line 4642: `play,1,0,morak001,22,BCTB.C,K`

Within one plate appearance, the pitch letters `BCTB` and `BCTBC` agree as a prefix. The dot-stripped strings are `BCT*B` and `BCTBC`. They first differ at character 4 (`*` versus `B`), breaking the prefix.

## MIN201707050 — 2017MIN.EVA:7047 (pitchLettersRewritten)

> Line 7046: `play,6,0,escoy001,21,TB1B>C,SBH;SB2`
>
> Line 7047: `play,6,0,escoy001,22,SB1B>C.S,K`

Within one plate appearance, the pitch letters are `TBBC` and `SBBCS`. They first differ at letter 1 (`T` versus `S`), breaking the prefix.

## NYA201005290 — 2010NYA.EVA:3211 (pitchMarkersRewritten)

> Line 3210: `play,7,0,keara001,10,B>1C,SB2`
>
> Line 3211: `play,7,0,keara001,11,B1>C.X,S8/L8LS.2-H`

Within one plate appearance, the pitch letters `BC` and `BCX` agree as a prefix. The dot-stripped strings are `B>1C` and `B1>CX`. They first differ at character 2 (`>` versus `1`), breaking the prefix.

## NYA201105100 — 2011NYA.EVA:2795 (pitchMarkersRewritten)

> Line 2794: `play,3,0,getzc001,00,N1,CS2(16)`
>
> Line 2795: `play,3,0,getzc001,12,N.BCFX,S8/F8RS-`

Within one plate appearance, the pitch letters `N` and `NBCFX` agree as a prefix. The dot-stripped strings are `N1` and `NBCFX`. They first differ at character 2 (`1` versus `B`), breaking the prefix.

## NYA201308210 — 2013NYA.EVA:9546 (pitchMarkersRewritten)

> Line 9542: `play,2,1,romia002,10,B,NP`
>
> Line 9546: `play,2,1,romia002,10,*B.X,7!/SF/F7D+.3-H`

Within one plate appearance, the pitch letters `B` and `BX` agree as a prefix. The dot-stripped strings are `B` and `*BX`. They first differ at character 1 (`B` versus `*`), breaking the prefix.

## NYA201504280 — 2015NYA.EVA:1748 (pitchLettersRewritten)

> Line 1747: `play,3,0,longe001,02,CSB,WP.2-3`
>
> Line 1748: `play,3,0,longe001,22,SCB.*BS,K`

Within one plate appearance, the pitch letters are `CSB` and `SCBBS`. They first differ at letter 1 (`C` versus `S`), breaking the prefix.

## NYA201509050 — 2015NYA.EVA:10302 (pitchLettersRewritten)

> Line 10301: `play,8,0,river003,11,1CPB,WP.1-2`
>
> Line 10302: `play,8,0,river003,22,1CBB.SX,7/F7D+`

Within one plate appearance, the pitch letters are `CPB` and `CBBSX`. They first differ at letter 2 (`P` versus `B`), breaking the prefix.

## NYN201409260 — 2014NYN.EVN:12195 (pitchMarkersRewritten)

> Line 12190: `play,2,0,villj001,10,1B>S,SB2/MREV`
>
> Line 12195: `play,2,0,villj001,32,1BS.BBSX,63/G56`

Within one plate appearance, the pitch letters `BS` and `BSBBSX` agree as a prefix. The dot-stripped strings are `1B>S` and `1BSBBSX`. They first differ at character 3 (`>` versus `S`), breaking the prefix.

## SEA201207240 — 2012SEA.EVA:6640 (pitchLettersRewritten)

> Line 6639: `play,8,0,granc001,12,FBCFFB,WP.1-2`
>
> Line 6640: `play,8,0,granc001,22,FBSFFB.S,K`

Within one plate appearance, the pitch letters are `FBCFFB` and `FBSFFBS`. They first differ at letter 3 (`C` versus `S`), breaking the prefix.

## SEA201407100 — 2014SEA.EVA:6926 (pitchLettersRewritten)

> Line 6924: `play,8,1,saunm001,12,BCF,NP`
>
> Line 6925: `sub,ackld001,"Dustin Ackley",1,7,11`
>
> Line 6926: `play,8,1,ackld001,12,BFC.C,K`

Within one plate appearance, the pitch letters are `BCF` and `BFCC`. They first differ at letter 2 (`C` versus `F`), breaking the prefix.

## SFN201305300 — 2013SFN.EVN:4693 (pitchMarkersRewritten)

> Line 4692: `play,3,0,donaj001,32,BBFBF>1,POCS2(1363)`
>
> Line 4693: `play,3,0,donaj001,32,BBFB>F1.B,W`

Within one plate appearance, the pitch letters `BBFBF` and `BBFBFB` agree as a prefix. The dot-stripped strings are `BBFBF>1` and `BBFB>F1B`. They first differ at character 5 (`F` versus `>`), breaking the prefix.

## SFN201307240 — 2013SFN.EVN:8391 (pitchLettersRewritten)

> Line 8390: `play,8,1,franj004,02,FSB,WP.1-2`
>
> Line 8391: `play,8,1,franj004,12,SFB.X,53/G56`

Within one plate appearance, the pitch letters are `FSB` and `SFBX`. They first differ at letter 1 (`F` versus `S`), breaking the prefix.

## SFN201504180 — 2015SFN.EVN:962 (pitchLettersRewritten)

> Line 961: `play,7,1,mcgec001,02,SSB,WP.2-3;1-2`
>
> Line 962: `play,7,1,mcgec001,12,SFB.X,63/G6`

Within one plate appearance, the pitch letters are `SSB` and `SFBX`. They first differ at letter 2 (`S` versus `F`), breaking the prefix.

## SFN201606150 — 2016SFN.EVN:5663 (pitchMarkersRewritten)

> Line 5662: `play,1,0,lucrj001,10,B1>N,CS2(1)`
>
> Line 5663: `play,1,0,lucrj001,12,B1N.CCX,3/F3DF-`

Within one plate appearance, the pitch letters `BN` and `BNCCX` agree as a prefix. The dot-stripped strings are `B1>N` and `B1NCCX`. They first differ at character 3 (`>` versus `N`), breaking the prefix.

## SLN201208040 — 2012SLN.EVN:8335 (pitchLettersRewritten)

> Line 8334: `play,3,0,gomec002,12,1CSBN,BK.1-2`
>
> Line 8335: `play,3,0,gomec002,12,1SSBN.X,5/L5`

Within one plate appearance, the pitch letters are `CSBN` and `SSBNX`. They first differ at letter 1 (`C` versus `S`), breaking the prefix.

## TEX201104020 — 2011TEX.EVA:241 (pitchLettersRewritten)

> Line 240: `play,3,1,belta001,12,FC*B>B,SB2`
>
> Line 241: `play,3,1,belta001,22,FS*B>B.FX,9/F9M`

Within one plate appearance, the pitch letters are `FCBB` and `FSBBFX`. They first differ at letter 2 (`C` versus `S`), breaking the prefix.

## TEX201609210 — 2016TEX.EVA:11785 (pitchMarkersRewritten)

> Line 11784: `play,6,0,perec003,32,.BBBCF2,PO2(E1).2-3;1-2`
>
> Line 11785: `play,6,0,perec003,32,.BBBCF.B,W`

Within one plate appearance, the pitch letters `BBBCF` and `BBBCFB` agree as a prefix. The dot-stripped strings are `BBBCF2` and `BBBCFB`. They first differ at character 6 (`2` versus `B`), breaking the prefix.

## TOR201606120 — 2016TOR.EVA:4904 (pitchLettersRewritten)

> Line 4903: `play,2,1,saunm001,10,B>S,SB3.2-H(E2/TH)(NR)`
>
> Line 4904: `play,2,1,saunm001,12,B>T.FX,S9/L89M`

Within one plate appearance, the pitch letters are `BS` and `BTFX`. They first differ at letter 2 (`S` versus `T`), breaking the prefix.

## BOS201708250 — 2017BOS.EVA:10051 (reentry)

> Line 9924: `start,younc004,"Chris Young",1,7,10`
>
> Line 10033: `sub,ramih003,"Hanley Ramirez",1,7,3`
>
> Line 10051: `sub,younc004,"Chris Young",1,7,11`

younc004 occupied batting slot 7 for team 1, then ramih003 replaced him in that slot. He returned in slot 7, contrary to OBR rule 5.10(d).

## MIL201906050 — 2019MIL.EVN:5231 (strikeoutOnBuntFoulEndsInPlay)

> Line 5231: `play,4,0,alcas001,02,.CSX,K/BF`

The event records a strikeout on a foul bunt (K/BF), but the last pitch of 3 is X, a ball in play.

## BAL201309120 — 2013BAL.EVA:11218 (strikeoutWithoutThreeStrikes)

> Line 11218: `play,2,0,stewc001,11,BFS,K`

The event records a strikeout. The pitch string contains 2 strikes, short of the 3 required.

## ANA201107100 — 2011ANA.EVA:7118 (walkWithoutFourBalls)

> Line 7118: `play,3,1,abreb001,21,CBBB,W.1-2`

The event records a walk. The pitch string contains 3 balls, short of the 4 required.

## ANA201606150 — 2016ANA.EVA:5399 (walkWithoutFourBalls)

> Line 5399: `play,7,1,escoy001,22,CCFFB.B*B,W`

The event records a walk. The pitch string contains 3 balls, short of the 4 required.

## ARI201007030 — 2010ARI.EVN:5989 (walkWithoutFourBalls)

> Line 5989: `play,2,0,paulx001,22,BCFF1BFF1B,W.1-2`

The event records a walk. The pitch string contains 3 balls, short of the 4 required.

## ARI202306150 — 2023ARI.EVN:6120 (walkWithoutFourBalls)

> Line 6120: `play,7,1,perdg001,22,C1>C.FBBB,W`

The event records a walk. The pitch string contains 3 balls, short of the 4 required.

## CIN201505310 — 2015CIN.EVN:3825 (walkWithoutFourBalls)

> Line 3825: `play,7,1,vottj001,22,.CB1SFBB,W.1-2`

The event records a walk. The pitch string contains 3 balls, short of the 4 required.

## COL201406120 — 2014COL.EVN:5532 (walkWithoutFourBalls)

> Line 5532: `play,7,0,lastt001,22,SBBS+1FB,W.1-2`

The event records a walk. The pitch string contains 3 balls, short of the 4 required.

## HOU201605060 — 2016HOU.EVA:2365 (walkWithoutFourBalls)

> Line 2365: `play,7,1,altuj001,22,SCFBBB,W`

The event records a walk. The pitch string contains 3 balls, short of the 4 required.

## KCA201010030 — 2010KCA.EVA:12440 (walkWithoutFourBalls)

> Line 12440: `play,2,0,brigr001,22,CSBB>F>B,W.1-2`

The event records a walk. The pitch string contains 3 balls, short of the 4 required.

## KCA201104210 — 2011KCA.EVA:2187 (walkWithoutFourBalls)

> Line 2187: `play,5,0,cabra002,21,CB*BB,W.2-3;1-2`

The event records a walk. The pitch string contains 3 balls, short of the 4 required.

## KCA201305110 — 2013KCA.EVA:2455 (walkWithoutFourBalls)

> Line 2455: `play,5,1,cainl001,22,111CF1FBB>F*B,W.1-2`

The event records a walk. The pitch string contains 3 balls, short of the 4 required.

## MIA201208310 — 2012MIA.EVN:9667 (walkWithoutFourBalls)

> Line 9667: `play,5,0,baxtm001,22,CFFBBFB,W`

The event records a walk. The pitch string contains 3 balls, short of the 4 required.

## SEA201107020 — 2011SEA.EVA:6796 (walkWithoutFourBalls)

> Line 6796: `play,5,0,maybc001,22,CSFBFBB,W`

The event records a walk. The pitch string contains 3 balls, short of the 4 required.

The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at 20 Sunset Rd., Newark, DE 19711.
