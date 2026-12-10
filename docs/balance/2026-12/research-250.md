# Does Research pay between L150 and L250? (fu-110)

Summary: NOT SETTLED. Only 1 of 6 paired seeds ran (a Forge quiet window stopped the rest). On seed 1, "research on"
needed MORE fights to reach L250 (15,367 vs 7,050) but ended with higher dps (1.48M vs 0.56M) and more gold
(10.1M vs 2.8M). So on one seed Research does not speed up the climb to L250. "No research" alone spans 7,050 to 46,840
fights across seeds 1-6, so one seed says nothing yet. Needs "research on" seeds 2-6 before any call.

Setup: target L250, smithing on, default smith policy, max-fights cap 600,000. Every run took 4-16 s, so the cap is fine.

| seed | variant | reached | peak | fights | rebirths | gold | dps | research level |
|---|---|---|---|---|---|---|---|---|
| 1 | research on | yes | 250 | 15367 | 0 | 10087200 | 1480128 | 150 |
| 1 | no research | yes | 250 | 7050 | 0 | 2814764 | 561488 | - |
| 2 | no research | yes | 250 | 17310 | 0 | 7960853 | 1244902 | - |
| 3 | no research | yes | 250 | 15580 | 1 | 6975571 | 743815 | - |
| 4 | no research | yes | 250 | 8491 | 0 | 4006791 | 857133 | - |
| 5 | no research | yes | 250 | 19248 | 0 | 8047229 | 752396 | - |
| 6 | no research | yes | 250 | 46840 | 0 | 22982207 | 710198 | - |
| 2-6 | research on | not run | | | | | | |

Seeds 1-6 do not settle it yet (5 of 6 research-on runs missing). Seeds 7-10 not run.

## Appendix: raw result lines

```
[LATE250] research on  seed 1   reached=true peak=250 fights=15367 rebirths=0 gold=10087200 dps=1480128 research=150 ms=15597
[LATE250] no research  seed 1   reached=true peak=250 fights=7050 rebirths=0 gold=2814764 dps=561488 research=- ms=6301
[LATE250] no research  seed 2   reached=true peak=250 fights=17310 rebirths=0 gold=7960853 dps=1244902 research=- ms=5743
[LATE250] no research  seed 3   reached=true peak=250 fights=15580 rebirths=1 gold=6975571 dps=743815 research=- ms=4040
[LATE250] no research  seed 4   reached=true peak=250 fights=8491 rebirths=0 gold=4006791 dps=857133 research=- ms=6141
[LATE250] no research  seed 5   reached=true peak=250 fights=19248 rebirths=0 gold=8047229 dps=752396 research=- ms=14864
[LATE250] no research  seed 6   reached=true peak=250 fights=46840 rebirths=0 gold=22982207 dps=710198 research=- ms=14990
```
