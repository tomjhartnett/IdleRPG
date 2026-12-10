# Does Research pay between L150 and L250? (fu-110)

Summary (seeds 1-10, all 20 runs reached L250): Research helps a little, but not clearly. Fights to L250: research on
averages 14,152 (median 13,934), no research averages 17,262 (median 15,196); research was faster on 6 of 10 paired
seeds. The no-research mean is pulled up by one 46,840-fight seed, so the median is the fairer headline (about 8% fewer
fights). At L250, dps is 833k on vs 784k off (median 726k vs 751k, so no real difference) and gold is 9.30M vs 7.50M
(median 8.72M vs 6.71M, about 30% more). Verdict: mildly helps (gold clearly, fights slightly), no big effect either way.

Setup: target L250, smithing on, default smith policy, max-fights cap 600,000. Every run took 4-16 s, so the cap is fine.

| seed | variant | reached | peak | fights | rebirths | gold | dps | research level |
|---|---|---|---|---|---|---|---|---|
| 1 | research on | yes | 250 | 15367 | 0 | 10087200 | 1480128 | 150 |
| 1 | no research | yes | 250 | 7050 | 0 | 2814764 | 561488 | - |
| 2 | research on | yes | 250 | 10367 | 0 | 6910317 | 1179115 | 150 |
| 2 | no research | yes | 250 | 17310 | 0 | 7960853 | 1244902 | - |
| 3 | research on | yes | 250 | 13350 | 1 | 7090245 | 747598 | 150 |
| 3 | no research | yes | 250 | 15580 | 1 | 6975571 | 743815 | - |
| 4 | research on | yes | 250 | 18914 | 0 | 14263448 | 704985 | 150 |
| 4 | no research | yes | 250 | 8491 | 0 | 4006791 | 857133 | - |
| 5 | research on | yes | 250 | 11452 | 0 | 7360564 | 671639 | 150 |
| 5 | no research | yes | 250 | 19248 | 0 | 8047229 | 752396 | - |
| 6 | research on | yes | 250 | 12572 | 0 | 7316972 | 616886 | 150 |
| 6 | no research | yes | 250 | 46840 | 0 | 22982207 | 710198 | - |
| 7 | research on | yes | 250 | 14659 | 0 | 11739192 | 554690 | 150 |
| 7 | no research | yes | 250 | 14811 | 0 | 6443566 | 843927 | - |
| 8 | research on | yes | 250 | 14518 | 0 | 11527684 | 836223 | 150 |
| 8 | no research | yes | 250 | 11355 | 0 | 4938882 | 845288 | - |
| 9 | research on | yes | 250 | 9867 | 1 | 4839483 | 840632 | 150 |
| 9 | no research | yes | 250 | 8291 | 1 | 2716036 | 749345 | - |
| 10 | research on | yes | 250 | 20455 | 0 | 11876284 | 696506 | 150 |
| 10 | no research | yes | 250 | 23648 | 0 | 8100347 | 532069 | - |

## Appendix: raw result lines

```
[LATE250] research on  seed 1   reached=true peak=250 fights=15367 rebirths=0 gold=10087200 dps=1480128 research=150 ms=15597
[LATE250] research on  seed 2   reached=true peak=250 fights=10367 rebirths=0 gold=6910317 dps=1179115 research=150 ms=7920
[LATE250] research on  seed 3   reached=true peak=250 fights=13350 rebirths=1 gold=7090245 dps=747598 research=150 ms=5905
[LATE250] research on  seed 4   reached=true peak=250 fights=18914 rebirths=0 gold=14263448 dps=704985 research=150 ms=5718
[LATE250] research on  seed 5   reached=true peak=250 fights=11452 rebirths=0 gold=7360564 dps=671639 research=150 ms=9262
[LATE250] research on  seed 6   reached=true peak=250 fights=12572 rebirths=0 gold=7316972 dps=616886 research=150 ms=7570
[LATE250] no research  seed 1   reached=true peak=250 fights=7050 rebirths=0 gold=2814764 dps=561488 research=- ms=6301
[LATE250] no research  seed 2   reached=true peak=250 fights=17310 rebirths=0 gold=7960853 dps=1244902 research=- ms=5743
[LATE250] no research  seed 3   reached=true peak=250 fights=15580 rebirths=1 gold=6975571 dps=743815 research=- ms=4040
[LATE250] no research  seed 4   reached=true peak=250 fights=8491 rebirths=0 gold=4006791 dps=857133 research=- ms=6141
[LATE250] no research  seed 5   reached=true peak=250 fights=19248 rebirths=0 gold=8047229 dps=752396 research=- ms=14864
[LATE250] no research  seed 6   reached=true peak=250 fights=46840 rebirths=0 gold=22982207 dps=710198 research=- ms=14990
[LATE250] research on  seed 7   reached=true peak=250 fights=14659 rebirths=0 gold=11739192 dps=554690 research=150 ms=9866
[LATE250] no research  seed 7   reached=true peak=250 fights=14811 rebirths=0 gold=6443566 dps=843927 research=- ms=10559
[LATE250] research on  seed 8   reached=true peak=250 fights=14518 rebirths=0 gold=11527684 dps=836223 research=150 ms=3588
[LATE250] no research  seed 8   reached=true peak=250 fights=11355 rebirths=0 gold=4938882 dps=845288 research=- ms=4740
[LATE250] research on  seed 9   reached=true peak=250 fights=9867 rebirths=1 gold=4839483 dps=840632 research=150 ms=7876
[LATE250] no research  seed 9   reached=true peak=250 fights=8291 rebirths=1 gold=2716036 dps=749345 research=- ms=6962
[LATE250] research on  seed 10  reached=true peak=250 fights=20455 rebirths=0 gold=11876284 dps=696506 research=150 ms=11510
[LATE250] no research  seed 10  reached=true peak=250 fights=23648 rebirths=0 gold=8100347 dps=532069 research=- ms=10974
```
