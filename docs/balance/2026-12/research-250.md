# Does Research pay between L150 and L250? (fu-110)

Summary: Mildly, and not clearly. Over seeds 1-6 every run reached L250. Fights to L250: research on averages 13,670
(median 12,961), no research averages 19,087 (median 16,445); research was faster on 4 of 6 paired seeds, but seeds 1
and 4 went the other way and one no-research seed (46,840) skews the mean. Dps at L250: 900k on vs 812k off (+11%).
Gold: 8.84M on vs 8.80M off (no difference). Research does not cost extra fights on average (seed 1 alone suggested it
did) and ends slightly stronger. Seed spread is large (7k to 47k fights), so seeds 1-6 lean towards "helps a little"
but do not settle it; seeds 7-10 would firm it up (not run).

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

Seeds 1-6 lean towards Research helping slightly but do not settle it (high variance). Seeds 7-10 not run.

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
```
