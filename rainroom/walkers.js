/* Rain Walkers: a New York crossing at night in heavy rain. The people are invisible. You only see them where
 * the rain lands on them: beads running down their edges, drops bouncing off heads, shoulders and umbrellas.
 * They cross both ways, wash away in mid-step and are drawn in again further along.
 *
 * It plays by itself: nothing here listens to the music. The speed slider sets how fast time runs.
 * Walks are recordings of real people from mocap.cs.cmu.edu (funded by NSF EIA-0196217).
 */
(function () {
  var CH = 39, SCALE = [500, 500, 100, 100, 100, 100, 100, 100, 100, 100, 100, 127, 127, 127, 127, 127, 127, 100, 100, 127, 127, 127, 127, 127, 127, 127, 127, 127, 127, 127, 127, 100, 100, 127, 127, 127, 127, 127, 127];
  var WALKS = [[0.912, 1.186, 32, "//R/CwV/AQJ/+wb2kDsEgQD0Cv+C8RKGHg6G4AySwiLu94L3/JA8Avl/CQJ/AgJ/+wT1jjgCgfn/CQCC9BKFGQuF5AqatTHt+IL1+o02Bf5/BgF/AwF//APzjTQAgvEFBwCB+BOFFAiC7QmjqUjh+ILz+YsxCAF/A/9/AwB//APyiy7+gusJBgGB+RSFFgWB+wmunl7J94Lx+IouCgJ///t/AwB//ALxiCf7g+cKBQKB+RSGGwKBCgi1mWuE94Lx94otDAJ//Ph/AwB//QLwhiD5hOMLBASB+hSHIQCBFwe3l22B+ILy9YkrDQJ//fp/AgB//QPwhR35ht0KAwWB/BOJKAKEIwWym2DG+YLz84krDwB//fl/AgF//QTvhRn4iNgMAgaBABOLLwOILwOopEfg+YLy8okqD/5//Ph/AQF//AXuhBT3idMMAgeBAhGONwSMOQGcsTDq+YLy8okqEPx//Pl/AAF//AXugw73itAMAgiBAg+SPwWQP/+Rwxzs+YLx8okqD/p//Pl/AAJ//ATuggb2i88OAwiBAgyWRgeSQ/+I2Ajt+oLv8okpD/l/+/h//wN//ATvgvz0i9AQAwmBAgmaTAiTRACD7vvr+oLt8ogoDfl/+vd//wR//ATwg+7yidQSBQiBAgecTgmTQ/+BAezu+4Ps84gmC/p/+Pd//wR//APxh9zxh9wWBgiBAgecTgqUQ/+CDOLx+4Pq84clCf1/9/h/AAN//QLyiNfxidcbBgeBAgiaSwyTQQCCDt/1/IPp84cjBgJ/9/d/AQJ//QHyi9Hyi9EjBgaBAQqWRQ6SPwCBBunz/IPo9IYgAwh/+fl/AQF//v/zitT0kMUwBQWB/wyRPRCSPQGB/vfz/YPo84UeAA1//fx/AwB//v/1huD1m7RECQSB/w+MMRGPNwOB9wH1/oPq84Ub/BF/AP5/A/5//gD4g+z0pahbGQSB/RKJJxKNMgWC8AX2/YPs8oUb+RN/BP9/A/5//gD7gfr0r59xQwSB/BOHIBOKKweD6wb2/IPs84Ue9xJ/BwF/A/5//gD/ggnytZt3fAOB+xSGHROJJQmE5wj2+oPt84Yj9Q9/CAF/A/9//gEBgxfytpt2dwOB+BWGHRSIIAqF4wr1+ILw84gn8gx/CQF/AwB//QIDhyXysZ5kOwKC9RWHHxWHHAqG3gn09oLy84os8Qh/CgJ/AgF//QMCizD1p6dOJgGC8xSHIRaGGAuH2Qnz9IL084sx8AN/CwJ/AgJ//QQBjzn4mrY1GwCC8hOIIxeGFAuJ1Qj084L29I027/9/DAN/AgN//AUAkj/8jskgFP+C8hKIJReFDguK0gry8oL29pA67/t/DAR/AQR//AX/k0H/heAKEv6C8RKIJheEBQyK0gzx8YL2+JE+8Ph/DAR/AQV//AX9kkACgvb1Ef2C8BGJJxWE/A2K0w7v8YL3+pNA8fZ/DAV/AAR//Ab8kj4FgQXmEf2C7xCJJxSE9A6K0hDu8YL4/JNC9PN/DQZ/AAR//Af7kj8GggzdD/2C7xCIJhOE7Q+L0RPs84L4/JNB9/J/DQd/AAN//Af6kj8GgQvdD/6C7xCIJBKF6A+MzRbs9IL5/ZNB+vJ/DAd/AAN//Ab4kTwFgQblDf+C8BGHIRCG4w2PyBvt9oL4/ZI/"], [0.99, 1.262, 32, "Af79Av4E+gLm/Afvkz8FgQPr9QGC8QuFHwePxwePxxgQ94II9ptMBAH/AgEE+QLm+wfxkj4Cgfv29wKC9QyFHwiJ0wSZtioT+YEF9JVDCAQAAQIE+ALm+gjxkj3/gvL89wOB+Q6GIAaE5AOlqEUV+oH/8o85DAX/AAQD+APm+gfwjjb8g+v99gSB/Q+HIgKB+AOvnmQZ/IH78YovDwb9/wgB9wPm+gfviiz7hOf99QaB/hCIKP6BDQS4mH+0/YH38YYkEAb7/wr/+APl+gbuhyP6heP+9QeBARCKLPyFIAe6lnaB/4Hz8YMZEQX7/gr9+QTm+gbthRv6ht7+9QmBAxCMMvuKLwq2mWz1AYLw8oEREQP9/gr7+QXl+wXthBX5h9r/9QqBBA+ONv2POwusok/4A4Pr8oELEgD9/gr5+QXl+wbrhBD6idX/9AuBBQ6QO/+VRQqesDX0BYTm84EGEf79/wn4+gbl+wbrgwn6itL/9AyCBAuSQAOYSQeQxBn0BoXi9IEFEP39AAr4+wbk/Afsg/75i9D/9Q2CBAmVRAaYSQOG3Qb2B4bd9oEDDvz+Agv4+wbk/Afug/H4i9EB9Q6CBAiXRwmXR/6B9/P7CYfa94EADPz/Awz5/Abj/Ajzh931idcE9g2CBAiXRwyUQvqCDd4ECojY+IH/CvwCAw36/Abj/Qj0idX0idUH9w2CBAiWRQ6TQPeDF84OCojY+IH9B/wDBAz7/Afj/Aj1i9D0i9AM9wyCAwqUQg+SPviDFdARCofZ+IH8BP8FAw39/Afk/Aj1jcv1jcsS9guCAgyRPBGSPfmCDdkRCYfa+YEAAAMFAgv++wfk/Aj1jM73k8Ac9guBAA6ONxOSPPqBBuYOB4bd+IEB/QYFAQn++Qjl/Aj1h9z5nbAu9QmB/Q+LMBSRO/yB/PAMBoXi94IF+QcEAQj/+Afn+wn6g+34qKVL9QmB+RCIJhWQOP6C9PYOBIPo9oIK9QgFAAUA+Afn+woAgQD4sZ1s9wiC9RCGIBaMMP+C7vYQAYLu9YMT8ggGAAMC+Afn+goDgxX3t5h/VAeC8g+FGxaKKQGD6vkQ/4L09IUd8AUG/wIE+Qbn+gsGhyb2t5h/QgaC8A6EGBaIIwKE5fsQ/IH684ko7wME/wEF+gbn+wsGjDP1spxn+QSC7w2EFhaGHAOF4fwR+4EA8o0z7wED/wAG+QTo+woFkT32p6VLAwOC7Q2DFhaFFgSG3f0R+oEF8pI97v4C/wAH+gTn/AoDlUT4mrMyCAKD7AyEFhaEEQWI2P0R+YIK85dH7vwBAP8H+wPn+wkAl0f8jsgcBAGD6wyEFxaDCQWJ1f8Q+IIN9Z1P7/oCAf4H+wPn/An7l0cCheAI/wCD6wyEGBSD/gaJ1P8P94IP96JV8fkCAv4H+wPm/Qf4lkUHgfjy+gCD7AyEGRGD7wiI1gAO9YIQ+aZa8/gAA/0G/APo/Aj0lUMKggji9gCC7QuEGwyH3AyH3AIN9YMR+qhc9fj+A/wF/APo/AfxlUIMgw/W9ACC7guFHAuI1wuI1wQN9IMR+6hc+Pn9A/wF/ALm/AfwlEEKgw/V9QGC7guFHgqK0gqK0gcO9YIQ+qVZ/Pv9AvwE+wLn/AfvlEAIggrf8wGC7wuFHgmMzAmMzA0P9YIN+KBU"], [1.208, 1.338, 32, "/fv/B/MNCAb1HAAAk0AFggzj/wOF4haIIgiG3AWXui0A74L/5KFP///+BvUNBwb0HAD+kT0EgQPx9wKE4xaHHweH2wOcsTkB8IL9459NAgL/BfkNBgb1HAD8jzoDgf7/7wKE4xeGHQaF4AGlp0wB8oL84p1JBAUCBPwMBQb0HAH8jTYAgfYG7QKE5BiGGgSD6gCvnWv59IL64ZtFBgcCAv4LBQf0GwD7izL+gu0J6gOE4xmGGQGB+P+2l3+l9oL44JhBCAcCAAIJBgfzGwD4iSz9hOYK6wWE4xmGGf+BCAC8k3uM94L44ZY9CgcD/wUIBgj0GwD3hyb8heAK6weE5BqGGfyCFQO/kXiC+YL34ZM4CgUD/gYGBgnzHP/3hSD7h9sL6wmE5huHG/uFIwW7lG+w+oL34ZEzCwQF/ggFBgnyHQD2hBr6iNYL6wyE5hyIH/mJLgazmmLS/YL04o8wCwEH/goEBgryHQH2gxX5itEM7A6E5x2KI/mNOAWmpkvk/oLx4o4tCv8I/wsDBwrxHQH2gg/4jM0O7hKF6B2MKfqRPwWYtzHqAILv44wpCv0JAAwDCArxHQL2gQb3jcsQ7hSF6R6OL/uSQgOMzh3rAYPt5IomCfwKAgwDCArxHQL3gfv3jcoR7haF6h+QNP2TQgCE6QXsAoPq5YkiCPsMBA0DCQrxHQL3gvD2jcoU7heF6x+TOQCRP/2CA+7vA4Po5ogeBvwPBA4ECgrxHQL3hOf2jskX7RmF7B+VPQGQPfyDEt3yA4Tn5ocbBPsRBAwECwrxHQL4heP3kcMc6xqF7B+XQAKQPf2CEOLzBITm54YYAvsSAgwECwvxHQL5heD5lbwl5hmF7B+XQQORPf+BBvD1A4Tm54UUAP4SAQgDCwvyHQH6heH7m7M23RiF6x+XQAWQO/+B//37A4Po5oUR/gERAgYDCgzxHwL7g+j8oqpPzxaF6x+VPQWONwCB9gb+AoPp5YQQ/AMQAQUECQzxHwL+gvP9qKVtrhSF6R2UPAaNMwGC7goAAoPp5IUR+gUQAP8FCQvxHwMBgQD+rp94jxOF6RyTOwmKLQOD6A4BAIPq44YW+AUO//0GCArxHwMEgg78s5tzpxKE6BqSOgqIJQOE4w8B/oPr44Ya9wUN//sICAnyIAMGhBv5tZp9mRCE6RmROAuGHgSF3hAA/ILu44gf9gQL/voJBwnzIgIJhyf3s5tu3A2E6BiQOAyFFwWG2RH/+oLw4Ykk9gMJ/vkKBwj0IgMKjDL1raFb9wuE6BiPNgyEEQaI1RH++ILz4Yws9gAI//cLBgfzIgILkDv1o6pHAgmE5xePNgyDCwaK0BL99YL14Y8z9v4F//UMBwb0IQILlEH3mLgxBgeE5xeONAyDBQeLzRL884L34pI69vwDAfQNCAbzIAEJlUT6jcwcCQWE5heNMg2C/geMyhX78oL64pZA9/oCAvQNBgb0HgAGlUT/hOMHCgSE5BaMLwyD9QeNyRf68IL845lF+PoABPQNBwb1Hf8Ck0AFgfzvCgOE5BaLLAuE6wiNyRr774L945xJ+vr+BfMNCAb1Hv//kj8Hgg/aCgKE4xaJKAqF4giOxx7874L/5J5M+/r+B/MNBwb0HQAAkj8HgxPYAgKF4RWJJgmG3weSwST+74L/5KBO"], [1.12, 1.316, 32, "/Pz3AfgFCAb2/gb6k0EBgg/n/v+D6A+EFQyG4AmVvCoA+YEF75xNAAH3AfsFBgb2/wb4kT3/gQj49/6E5w+EFAqF4QecsjkD+4EE7pxMAwT3AP4EBQf2AAb4jzn+gQEC9/6E5w+DEwiD6Qamp1MI/oEE7ZlIBgf2//8EBAb1AAf4jTX8gfoG9P6E5hCEFAaC9wWvoHAeAYEB7JdGCAj2/gMCBAf1AAf3iS37gfQI8/+E5g+EFwSBBwW3mX88AoH/7ZZDCQj4/QX/BQj1/wf3hyb5gu8J9AKE5w+FGgKDFQe7ln/cA4H97ZQ/Cgb5/AX+BQj0AAf3hSD5g+oK9AWD6xCFHQCGIwq4mHbTBYH77ZI8Cwb8+wf9BQnzAgf2hBv3hOUK9QiC8BGGIP6KLQuxnmjjB4L47JA5CwP+/Af8BQnzAwf3hBn3ht4L9gqC9ROIJv6ONwumqFPsB4L17Y41CwEA+wj7BgryBAj2gxX2iNgL9w6C+xSKLP2SPguatT/sCILy7owyC/8B/An6BgrxBAj2gg/2idMM+BGC/xSNM/+UQwmOyCrqCYPv74suC/0B/Qr5BgrwBAj2gQf2itEN+ROCAxSROwCVRQeF4BroCoPs74kpCv0A/wr4BgvvAwj1gf/2i84O+RWDBROVQgGUQwWB+gjpC4Pr74glCfz/AAr3BwvtAwj1gvb2jcwP+ReDBhKZSAKSQAOCEvTuDIPr7ochCPv/AQn2CAztAwj2g+z2jskS+xiDBhCcTQORPQKFIOX2DoTq7oYcBvsAAQn0CAzsAwn2hOf4kMQW+BiDBg+eTwSQPAOEHer4DoTq7YUZBP0AAQnzCA3sAgn3heL5k74e9BiDBQ6eUAWRPQSCEfP8D4Tq7YUWAf8BAAbyBw3qBAr4heL8mbYq7xaDBA6cTQaPOgWCCwABEITp7IQV/wIAAATyBg7qBAv4hOcAoK0/4hWDAw6ZSQaONwaBAwcEEITq7IQU/AT+AAPyBg3qAwv6gvECp6ZXyhODAA6WRAiLMgiC/AwEEITq7IQU+gb+///zBg3qAwv9gf4EraBnqxKC/Q2UQAqIKgmC9w4FD4Pr7IQV+Ab+/v31BgzrAgr/ggwFsZ1pyBGC+w2RPAyGIgqC8w8GDYPs7IUa9gX+/vz2BgvrAgoAgxgEsJ5j7A+C+A2POAyEGwqD7hAGC4Lv7IYd9QP9/vv4BgrtAQkBhyUFqqNV/AyC9Q6NNA2DFAuE6hEFCYLy7Ici9AH8/vr7BgnuAQgBii8GoqtDAAqC8w+MMA2DEAuF4xEFBoL07Iko9P76/vn9CAjx/wgBjjgGmLgxBQmC8Q+KLA2CDQuH3REDBIH27Isu9Pz5/vj/BwfzAAYBkT4FjskfCweD7w+JKQ6CCAyI2BMCAYH47Y419fr4//cACAfz/wYAk0IGht0ODAWD7Q+IJQ6CAQyJ1RQB/oH675E89fn5APcCCQb0/wb/lEQGgvQBCQOD6w+HIQ6C9wyK0xUA+4H98JRB9vj5AfcDCQb1/wb+lEMGgQfwAgKD6w+GHQ6D7wyMzxf9+oEB8JdF+Pn5AvcECgb2/wb8lEMFgxTh/QGD6g+FGg6E5wyNzBr9+YED8JpJ+fr3AvcECgb2/gf8lEIDgxff/gCD6g+EFw2F4wuRxCH9+YEE8JtL"], [1.141, 1.512, 32, "//vxDfYRBAEM/gL8lEIChBvcAfaWuwiH2waG3AyYuDMm9ogpArpqAQHzDvgTBP8M/wP7lUUDgQ3s/vaTwAmH2waI2AidsUwp9YUeALFjAgb1D/oTBPwM/wP6lkYCgf72+/WSwg2G4QWI1gekqWr884MR/qZZBAr0Dv8UBPsM/gL4kDwAgff7+veOyA+F6AKD5wSxnXdC84MF/JxOBwv0Df4SBPsM/wH3jjj/gu7++fmK0hGE8QGC8wW8ln+39YP7+5RBCArzDP8OAvwK/wH1izEAg+b+9fuG3ROD/QCBAQfAk33M+IP0+I0zCQnzCgELAfwKAAL0iCgAhOH+8/yD6hSECv+CEQi9lWwY/ITs9YglCgfzCgIHAP4IAQLzhiEAhtv+9P+B9ROGGv+FIAqznFINAIXl9oUbCwXzCAMC/wAGAQLzhBkAh9b98QGB/xKLLP+JLQ2mqDb/BIbg9YMPDAPzBwT//wED/wLzghD/idH/7wSBCQ6SPP+POguWuhz/B4jb84MFDAL0BwX9/wMDAAT1gQX+is8A7waDFAuaSgCTQgmK0gX/C4rV8oP9C//1Bwb7/wQCAAX2gfr9is8B7wmFHQakVwGXSAWC7PICDozQ84P2Cv34CAf7AAUB/wb4gu78is8E7wqHJQawYQGaSwOBBOIIEJDI9IPxCfz6Bwj7AQYA/wb6h9r6iNYG8AuJKwS6aQGcTgKCE9cME5HF9YPuB/v9CAn8AQcA/gf6idP6idIK8wyKLgPCbgKdTwGEGtQOFZHH9oToBvz/CAr9AgkA/Qf7jM37jM0S8g6KLgTHcQOcTwCDF9YRF5HG9oTmA/8ACQr9AQoC/Af8j8f8j8cd8g+JKgXIcgWbTQGCDekNGJHH94ToAgL+CQj8AwwC+wf7jM7+mbYy8RGHIgfDcAWbTAGBAvYOGI/L+IPr/wT8Cgf7Aw0D+wf7ht0Bp6ZR9RKFGQq6agWZSQOB+P0RFovT+YLx/AX+CgX8Aw4C/Af8g+0CspxuDxGEEw2tYAeVRAWC7/4TFYfe+oH1+QX+CQMAAw0D/gf+gf4Bu5ZvPQ+DDxCgUgiQOweE6f8UE4To/IH/9gT+CQIEAwwEAAYBgg79u5ZjMw6CCRKVQwmNNAiF4/8WEYLz/IEM9AL+CQEGAgsHAAcEhBz6tJtYJAyCAROONQqJLAmG3gAXD4L8/YQd8v/+Cf8JAQoJAAcFiCr5qKY/DgyC9hKIKAqHJgqI2AAYDIEG/okv8v3+Cf8LAQkKAAYEjDT5mrcpDAqD6hCEGwqGIAyL0QEZCYIP/5E/8/v8Cv4OAQgKAAUDjzr6jc4PCgiG3g6CDwmEGQ2NzQMcBYMYAZtO9Pn7Cv0PAgcLAAUBkT7+hOn2CgaJ1AyBAwmCDw6NzAYcAYUgBKdb9fj5C/sQBAcLAAX/kj8BgQThCAKNygqB+QmCBQ+Oywod/ocoBbBj9vb4C/kQBAYMAAT/k0AChBrNBv+RwgmC8AiB+xCPyQ4e/IouBbdo+fb2DPkQBQYM/wT+kj8DiCrAAvyUvQeD6QeC8Q+QxhUh+owyBbxr+/bzDPcRBAUM/wP+kT0BijC/APqXuQaE4weD6g6Swh0k+YwzBL5t/ffzDfYSBAMM/gL9kj8ChyfI/veYuAaG3gaF4w2VvSUl+IswA75s"], [1.222, 1.344, 32, "AwDx+Pz5BgEQ2vjzkj7+gQP4CveH2wqC+QmI1wmTvyr/6oklBNN3AwPz+Pz5BAES2vnzkj/+gfkCBfeF4AmB/AmI2AibtDsB7IciAtB1Awb1+P77AgAV3PrzkDv9gvEGBPeE5gmBAgeF4gemp1QF7oYdAslyBAb1+f/7AAAW3vryjjb8g+oHBPiD6gqCDASC7wSwnnUR8YUZAL9tBQX1+QP5AAEY4Prxiy77hOYHA/mC7QqEGgKB/wO4l3/m84QV/7VmBgP2+AX5AAEb4frxiCf6heIIBPyC8AmHKAGCDgS8lXqM9YMR/apdBgH4+AT5AAIb4vrxhiD5ht8JBP6B8wiOOACFHAO6lmes+IIL+59RBwD79wT5AQMd5fzwhRr3h9oJBQGB9wWWRwCIKAKym1i8+4IF+ZVEB/3+9wT6AQQd5fzwhBX3idYKBQWB+gKhVgGMMv+npkjN/YL9+I02B/wB9wP7AQQd5v7wgw/2itEKBgiB/f+tYQOPOfuatTPfAIL294gnBvsE9gX8AgUe5v/wggf0i88LBguB//u5agWRPfiNyh3sAoPv9oQXBvsH9wX9AwUe5gDxgv7zjM8NBw2CAfjEcQaSPvaE5Af1BYTo94IIBfsJ+AT+BAYd5QDxgvTzjM4PBxCCAvbOdQeRPfiB/fD7BoXh+IL7BfwL+AT+BAYc5gDyhOjyjM8SCBGCAvXTdwaSP/2CDOL7CYfb+oLwA/0M+QX/BAcb5f/yht/yjc0YCBKCAPTWdweTQQKCEd74ConX+4PpAgAM+QT+BAcZ5f/yiNnzkMUfBxGC/vbTdgqTQAKCDOH5C4nU/YTkAAQL+AT8AwcY5f7ziNjzlrsqBxGC+fbMdAySPwKBBPD5DYrU/oTj/ggK+AH7AggX5P30h9z0oK47Bg+C9frCbw6SPgKB+f38DYnW/4Tl/QoI9//6AQgV4/33hOT1rKJVBQyC8v20ZRCRPAKC7wL/DYfZ/YPp+goI9/76AQcT4v77gvP2t5l1EgmC8AGmWRKPNwKD5wX/DIbe/ILx+QgI9/36AgYR4v/9gQT1v5N5eAaC8QSZShOMMgOF4gYAC4Tk+4H8+AYG9/v8AgUQ4v//ghPzwpJvfwOC9AiPOBKKLAWG3gcACoPr+oEI+AQE9f38AwQP4v/+hR/zvpVkawCC9AyIJhGHJQaH2QgAB4Hy+YMX+AIA9vr8AgMP5P/+iCv2tZpbP/2C8gyEFxGFHgiI1wkABIH7+Ycn+P/89vv7AwIP5P79jTX6qKVMJPyD7QyCDBCEGQmJ1Ar9AIEE+o02+f369v37AwIP5fz6kDz9mrU2F/qE5wuCBA6DEgqL0Af++4EM+5ZG+fr49/r5BAEP5Pv5k0EBjcsfE/mF3wuC/g6CCQuLzwz+94IS/KFU+/n3+Pz5BgIP4/v3lEIDhOUHD/iH2gqC+gyB/wyLzw7+8oQY/q1g+/j1+fv5BwEQ4fr2lEIEgf3yC/aI1wqC9gyC9AyL0BD/74UdALhp/fjz+Pv4CAEP3/n2k0EDgg7iCPaJ1gmC9AuD6gyLzxP+7YciAsNv//ny+Pv4CAEP3Pj1k0ABghLeB/aJ1QmC9AuF4QyMzRj864glA8tzAPvx+Pr4CAEQ2/j1kj//gg3oCPaI1wmC9QqH3AuPxiD96oknBNF2"], [1.233, 1.407, 32, "/v71/PQAB//uAv76kDwCgxbi+QWE5wmFIA2D8AebtCoG9oIM6ZxLAAL2+/UABADuA//5jzkAgg3v+AWE5gmFHguD7weiqzoJ9oIL6JtJAgX4+/gAAwDuBf/4jjj+gQT59QWE5wmEHAmC8weqo1QR94IJ55pHBAj5+voCAgDtBQD4jTb9gfz/9AaD6QuEGweB/QeynHIz+YEG55dDBgj4+vwBAwDuBQD3izH7gvMC9AeD6g2FHQWCCgW5ln5g+4ED55U/CAj4+f8AAgHuBAD1iSv6g+0F9QqD7A2GHwOEFwW9k39d/IEC6JI6CQf4+QD/AwHuBf/1hyX6hOYG9wuD7hCHIgKHIwW8lHcJ/oEC6I81CgX5+QD+AwLuBf/0hSD5heAH+A2D8BKIJgGLLga1mWj7AIEB6Y0wCwP7+gH8AgTtBf/0hBr4h9sI+hCD8hOKKgCPOAaqolT5AYH/6owuCwH8+gL8AwXtBQDzgxX3idYJ/BSD9BOMMACTQAaesED3A4H86ostC/79+wL7BQXsBADzgg/3itEK/ReE9hKONQCWRQeSwiz1BIH664oqCvz+/AT6BgbrAwHzggb2jM4K/hqE9xKROgCYSAaI2RrzBoH464opCvr+/QT5BwbqBALzgv31jM0M/hyE+RGTPwGYSASC8wnyB4L27IkoCPn//wX5CAbpBALzgvP1jcsO/x6F+xGVQgOWRQGCDfLxCIL07YknBvkB/wX5CQbpBAL0g+v1jsgR/SCF/BGWRQWTQf6FINvzCYLz7YglBPkDAAX4CQbpBQL1hOb2ksIX/CCF/RKXRgWTQACGItr0CYLy7YcjAvsC/wX4CQboBQH2heP4lroh9h+F/hKXRQeUQgKDFuj4CoLx7ochAP4C/gP4CAbpBgH4heP7nbEw6h6F/ROWRAiUQgKCDfb/CoLy7oYf/gIB/QD3BwbpBgH5g+v9pahH0xyE/BOUQAmTQQOBAwMFCYLz7oUd+wQA/P/3BgbpBgH8gvb+rp9fqhqE+RSTPguSPgSB+QkICYL07oUd+QT/+/v4BQXpBgAAgf38t5g32RiE9xKROw2QPAWC8Q4JB4L17YYe9wX++/n5BQTpBgADghD5u5VVoheD9RGQOQ+MMwaC7A8KBoH37Ych9gT9+vn6BQPqBgAGhR/5t5hmvRSD9BCONhCKLQeE5hAHBIH67Igl9gL8+vj7BQLqB/8GiSr4sZ1c3hGD8xCNMxGIKAeF4BAHAoH964kp9QH7+vf8BAHrCP4GjDT5p6VJ7g+D8g+MMBGGIgeH2hEGAIH/64wv9v/7+vb9BAHrB/4FkDz7m7M29w2D8A2LLxGFHQiJ1REF/YEA64829v75+vX+BQDsB/0Dk0H+kcMj/AuD7gyKLRGEFgiK0BIE+4ED65I89/z4+/X/BgDtBv0BlEMBh9gR/wmD7AqJKxCDDwmMzBID+YEF65VB+Pv3/PT/Bv/uBv3/k0IFgvL+/QiD6wmIKRCCBwmNyRMD+IEG65hG+Pv1/PMABv/uBf3+kj8Hggrr+geD6AiHJw+C/gqPxxUC94IJ65pJ+vv0/fMAB//uBP39kDwGhBvc+AaE5wiHJg6C9wqRwxgC9oIL65xL/Pv0/fMAB//uA/38kDsEhR7Z+gWE5wiGIQ6C8gmVux8D9oIM6pxL"], [1.442, 1.574, 32, "/QT1DfMGBQL6+w/8lkb7hBnoCwiNyg6L0guQxQuQxT4Q4YYTErJj/Qb2DfgHBAL6+g/9lUT6gg/5CweNygyL0QqSwAqTwFAL4oYPD69g/wn4DPoHAwH6+g/+lEP2gQQABwaMzAyJ1AiL0AuhrGoG5IULDKpdAgr6C/8GAwD7+Q78kDv0gf0ABgaK0QyH2wSF4A2wnn/254QHCqVYBAj6CwQGAwD7+w36ijDzgvoABgWI1w+F5ACC8hC8lXuK6oMEB59RBgb6CwQEAgH6/Qz5hyXzgvgABgaF4BGD8P6CAhTBk3GB7IMCBJpLCAP7CwQCAgL6/gz4hBv0gvUABwaD6hKC/v6DERW+lW2B7oP9AZVDCgH+CgQAAQP6AQ32ghD0gvMBCAeB9A+DEv6FHhO3mmGn74P4AJE9Cv4CCgP/AQT3Ag32ggrzg+0CCQmBAAuGJP+JKhGro07N74Pz/443C/sFCQT+AQX5BQ72ggfzheUCCQuBCwWNNwCNNA6esDze7oTs/4wyC/gICQX+AgX4Bg/2gQLyht4DCw6DFv6XSAKQOwuRwyXo74Xl/4ouC/YJCgb9AgX4BhD1gvfyh90EChCGIPehVQSSPwWG3A3z74fe/ogoCvULCgj8Awb3BhD0hObzhuAFChKJKfGsXweTQACB9/T78Ija+4YiCfYMCwj7AwX3BRDzh930h90HCxKLL+23ZgqVRPyCDN0C8onV+YQaCfcNDAr7BAX2BRDzidb0idYMCxKNNOrAbAqZSv2DFtIL84vQ+oMUB/oMCwv5Awb2BBH0jM/0jM4TCxKONujHbwqZSv6DFNYL9ovQ9IIKBPwKCwr3Awb2BBH2j8f2j8cfCBKNNOfMcQmXRwOCDesH+orR8oIAAgEJCgb2Awf2AxH3ksH3ksEwDBKMMObMcQmXRgSBA/4J/IjV8IL4/wUICQT0AQj2ARL6kcL2mrZNIBOKKuXIbwmVRAiB9wgM/YfZ7YP0/AgJCQD1AQf2ARMCh9jwraFlSBKII+fBawqRPQuD7QkP/Ybd7IP0+QgKCfv3AQj1ABQIg+zsuphpeBGGHem2ZAuMMwyE6QoQ/IXf7IL5+AgLCfn6Agf1ABQLgf7pwJVhew+FF+6qWwuIKA2E5goQ+4Ti7IL/9gYKCfr+AAf2ABUMgg/pvJdZZw2DEvSeTwyFHg2F4wsR+ITl7oIK9QQICfoBAQb2ARMLhR7qtJ1NSwyDCvqVQw2DFQ2G3wwQ9oPr8YMU9QEGCvoDAQX3ABMKiSzsqadAPAyCAgCONg2CDg6H2w0O84Ly9IUg9v8DC/kFAQX3/xIIjjfum7YtMQyC9waIJw2CCBCJ1g0M7oL2+oov9v0AC/cFAgX4/hIGkj/yjcwXKAyD7QuEFw6B/xGK1BEL6oP8AJA89/v9DPYFAwX5/REDlEL3hOgAIwuF4xCDBw6C9RGL0hQM54MCBpdI9/r7DfUFBQT5/REBlEP7gQfqHQuH2xOD+A6D6xGL0BgL5YQICp5R+fv3DfQFBQT5/BD9lUT/hR/WEQqK1BaF6A2G4A+L0B0M44UMD6ZZ+vz1DfMFBgT5+w/9l0f/hyfMCwmLzxSH3g6K0g6K0iUM4oYQEaxe+//1DfIFBgP6/A/7l0f+hiTSCwmNyxCJ1w2Nyw2Nyy8P4YYTErBh"]];
  var CAM = 0.98, BONES = 20, POINTS = 14000, PX = 1000, BW = 2400, BH = 640;   // eye height (m); backdrop scale
  var S = null, dead = false, now = 0;
  var rnd = Math.random;
  function rr(a, b) { return a + (b - a) * rnd(); }

  // ------------------------------------------------------------ recorded walks
  var clips = null;
  function decode() {
    clips = WALKS.map(function (c) {
      var raw = atob(c[3]), d = new Float32Array(raw.length);
      for (var i = 0; i < raw.length; i++) { var b = raw.charCodeAt(i); d[i] = (b > 127 ? b - 256 : b) / SCALE[i % CH]; }
      return { v: c[0], stride: c[1], n: c[2], d: d };
    });
  }
  var F = new Float32Array(CH);
  function pose(c, ph) {
    var f = (ph - Math.floor(ph)) * c.n, i = Math.floor(f) % c.n, j = (i + 1) % c.n, k = f - Math.floor(f);
    for (var q = 0; q < CH; q++) F[q] = c.d[i * CH + q] * (1 - k) + c.d[j * CH + q] * k;
  }
  function dir(o, out) { var x = F[o] + out, y = F[o + 1], z = F[o + 2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }
  function turn(v, rx, ry, rz) {                      // roll, then pitch, then yaw
    var c = Math.cos(rz), s = Math.sin(rz), x = v[0] * c - v[1] * s, y = v[0] * s + v[1] * c, z = v[2];
    c = Math.cos(rx); s = Math.sin(rx); var y2 = y * c - z * s, z2 = y * s + z * c;
    c = Math.cos(ry); s = Math.sin(ry); return [x * c + z2 * s, y2, -x * s + z2 * c];
  }

  // ------------------------------------------------------------ the crowd
  // Every walker has a lane of their own, so nobody walks through anybody.
  function crowd() {
    var P = [], z, i, d = 1;
    [3.1, 4.1].forEach(function (q) { P.push({ z: q + (S.asp < 0.8 ? 0.9 : 0), near: true }); });
    for (z = S.asp < 0.8 ? 6 : 5.2, i = 0; z < 25; i++) { P.push({ z: z }); z += (0.62 + z * 0.045) * (S.asp < 0.8 ? 1.7 : 1); }
    P.forEach(function (p) { d = -d; p.dir = d; fresh(p, true); });
    return P;
  }
  function edge(p) { return S.asp * p.z / S.f + 0.9; }
  function fresh(p, first) {
    if (!first && rnd() < 0.35) p.dir = -p.dir;
    p.c = (rnd() * clips.length) | 0;
    p.v = clips[p.c].v * rr(0.86, 1.02); p.ph = rnd(); p.h = rr(0.93, 1.06); p.w = rr(0.9, 1.12);
    p.umb = rnd() < 0.3; p.coat = rnd() < 0.45; p.yaw = rr(-0.13, 0.13); p.seed = rnd() * 100;
    p.x = first ? rr(-1, 1) * edge(p) : -p.dir * (edge(p) + rr(0, p.near ? 1.4 : 3));
    p.vis = first ? 1 : 0; p.on = true; p.t = rr(2, 9); p.foot = [[0, 0, 9, 0], [0, 0, 9, 0]]; p.sway = 0; p.sv = 0;
  }
  function step(p, dt) {
    p.x += p.dir * p.v * dt; p.ph += p.v * dt / (clips[p.c].stride * p.h);
    p.foot[0][2] += dt; p.foot[1][2] += dt;
    p.t -= dt;
    if (p.t <= 0) { p.on = !p.on; p.t = p.on ? rr(5, 12) : p.near ? rr(1.1, 2) : rr(1.2, 3.2); }
    p.vis = Math.max(0, Math.min(1, p.vis + (p.on ? dt / 1.1 : -dt / 1.5)));
    if (p.x * p.dir > edge(p) + 0.3) fresh(p, false);
  }

  // Bones for one walker, eight numbers each: from (x, y, z, radius) to (x, y, z, radius)
  function bones(p, B, at, dt) {
    pose(clips[p.c], p.ph);
    var h = p.h, w = p.w, ya = Math.atan2(p.dir, 0) + p.yaw, cy = Math.cos(ya), sy = Math.sin(ya), n = 0;
    function put(a, ra, b, rb) {
      [a, b].forEach(function (v, k) {
        var o = at + n * 8 + k * 4;
        B[o] = p.x + (v[0] * cy + v[2] * sy) * h; B[o + 1] = v[1] * h; B[o + 2] = p.z + (-v[0] * sy + v[2] * cy) * h; B[o + 3] = (k ? rb : ra) * h;
      }); n++;
    }
    function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
    var side = [11, 25], leg = [], low = 0, k, o;
    for (k = 0; k < 2; k++) {
      o = side[k]; var hip = turn([k ? -0.088 * w : 0.088 * w, 0, 0], F[3], F[2], F[4]), T = dir(o, 0), Q = dir(o + 3, 0), pt = F[o + 6];
      var knee = add(hip, T, 0.44), ank = add(knee, Q, 0.41);
      low = Math.min(low, ank[1] - 0.08 * Math.cos(pt) - Math.max(0.194 * Math.sin(pt), -0.078 * Math.sin(pt)));
      leg.push([hip, knee, ank, pt, F[o + 7] * 0.7]);
    }
    var up = [F[0], -low, F[1]];
    // 0-5 legs
    for (k = 0; k < 2; k++) {
      var L = leg[k], a = add(L[0], up, 1), b = add(L[1], up, 1), c = add(L[2], up, 1);
      put(a, 0.082 * w, b, 0.058); put(b, 0.055, c, 0.036);
      var heel = add(c, turn([0, -0.05, -0.06], L[3], L[4], 0), 1), toe = add(c, turn([0, -0.06, 0.17], L[3], L[4], 0), 1);
      put(heel, 0.036, toe, 0.024);
      var ft = p.foot[k], wy = (c[1] - 0.08) * h, down = wy < 0.045;               // a step: remember where, for the splash
      if (down && !ft[3]) { ft[0] = p.x + (c[0] * cy + (c[2] + 0.05) * sy) * h; ft[1] = p.z + (-c[0] * sy + (c[2] + 0.05) * cy) * h; ft[2] = 0; }
      ft[3] = down;
    }
    // 6 torso, 7-8 shoulders, 9 neck, 10 head
    function chest(v) { return add(turn(v, F[6] + 0.05, F[5], F[7]), up, 1); }
    var sh = [chest([0.182 * w, 0.47, 0]), chest([-0.182 * w, 0.47, 0])], nb = chest([0, 0.52, 0]), nt = chest([0, 0.62, 0.015]);
    put(chest([0, 0.45, 0]), 0.17 * w, add(up, [0, 0.02, 0], 1), 0.15 * w);
    put(nb, 0.045, sh[0], 0.05); put(nb, 0.045, sh[1], 0.05); put(nb, 0.056, nt, 0.05);
    var hd = add(nt, turn([0, 0.115, 0.02], F[9] * 0.7, F[8] * 0.7 + F[5], 0), 1);
    put(hd, 0.078, add(hd, [0, 0.12, 0], 1), 0.118);
    // 11-14 arms; the second hand carries the umbrella
    var grip = null;
    for (k = 0; k < 2; k++) {
      o = side[k]; var s = k ? -1 : 1, U = dir(o + 8, s * 0.09), E = dir(o + 11, s * 0.05);
      if (k && p.umb) { U = [-0.2 + U[0] * 0.2, -0.93, 0.3 + U[2] * 0.2]; E = [0.2, 0.62, 0.76 + E[2] * 0.1]; }
      var el = add(sh[k], U, 0.29), ha = add(el, E, 0.33);
      put(sh[k], 0.052, el, 0.04); put(el, 0.038, ha, 0.026); if (k) grip = ha;
    }
    // 15 coat, swinging a beat behind the legs
    var want = (leg[0][1][2] - leg[0][0][2] + leg[1][1][2] - leg[1][0][2]) * 0.3 - 0.05;
    p.sv += ((want - p.sway) * 60 - p.sv * 7) * dt; p.sway += p.sv * dt;
    var open = Math.max(Math.abs(leg[0][1][2]), Math.abs(leg[1][1][2]));
    put(add(up, [0, 0.1, 0], 1), 0.145 * w, add(up, [0, -0.46, p.sway], 1), 0.2 * w + open * 0.2);
    // 16 umbrella: the grip and the crown. 17-18 footfalls. 19 which way they face
    var tilt = 0.12 + Math.sin(now * 1.3 + p.seed) * 0.02, crown = add(grip, [0.05 + Math.sin(now * 1.7 + p.seed) * 0.02, 0.78, tilt], 1);
    put(grip, 0.008, crown, 0.56);
    for (k = 0; k < 2; k++) { o = at + n * 8; B[o] = p.foot[k][0]; B[o + 1] = 0; B[o + 2] = p.foot[k][1]; B[o + 3] = p.foot[k][2]; n++; }
    o = at + n * 8; B[o] = cy; B[o + 1] = 0; B[o + 2] = -sy; B[o + 3] = 0;
  }

  // One shared list of drops, shuffled so that any number of them, from the front, covers a whole body evenly.
  function dropList() {
    var W = [[0, 90], [3, 90], [1, 95], [4, 95], [2, 60], [5, 60], [6, 100], [7, 75], [8, 75], [9, 22], [10, 170], [11, 70], [13, 70], [12, 75], [14, 75], [15, 130], [16, 520], [17, 85], [18, 85]];
    var sum = 0, D = new Float32Array(POINTS * 4); W.forEach(function (q) { sum += q[1]; });
    for (var i = 0; i < POINTS; i++) {
      var r = rnd() * sum, k = 0; while ((r -= W[k][1]) > 0) k++;
      D[i * 4] = W[k][0]; D[i * 4 + 1] = rnd(); D[i * 4 + 2] = rnd(); D[i * 4 + 3] = rnd();
    }
    return D;
  }

  // ------------------------------------------------------------ the street, painted once
  // Everything above the horizon. x runs across the view, y up from the horizon; one unit is one eye-distance.
  function paint() {
    var c = document.createElement('canvas'); c.width = BW; c.height = BH;
    var g = c.getContext('2d'), s = 42, X = function (x) { return BW / 2 + x * PX; }, Y = function (y) { return BH - y * PX; };
    function R() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    function box(x, y, w, h, col) { g.fillStyle = col; g.fillRect(X(x), Y(y + h), w * PX, h * PX); }
    function glow(x, y, r, col, a) { var q = g.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * PX); q.addColorStop(0, 'rgba(' + col + ',' + a + ')'); q.addColorStop(0.35, 'rgba(' + col + ',' + a * 0.3 + ')'); q.addColorStop(1, 'rgba(' + col + ',0)'); g.fillStyle = q; g.fillRect(X(x - r), Y(y + r), 2 * r * PX, 2 * r * PX); }
    var sky = g.createLinearGradient(0, 0, 0, BH); sky.addColorStop(0, '#060507'); sky.addColorStop(0.55, '#100c0e'); sky.addColorStop(1, '#211819'); g.fillStyle = sky; g.fillRect(0, 0, BW, BH);
    glow(0.12, 0.1, 0.55, '190,170,172', 0.2);

    function windows(x, y, w, h, nx, ny, lit, dim) {
      for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) {
        var on = R() < lit, a = on ? dim * (0.45 + 0.55 * R()) : 0.05, warm = R();
        box(x + (i + 0.22) * w / nx, y + (j + 0.2) * h / ny, w / nx * 0.56, h / ny * 0.6, on ? 'rgba(' + (warm < 0.75 ? '236,214,186,' : '190,205,225,') + a + ')' : 'rgba(150,150,170,' + a + ')');
      }
    }
    // far towers, half lost in the rain; the tallest steps up to a needle
    [[-0.42, 0.1, 0.3], [-0.31, 0.07, 0.24], [0.27, 0.09, 0.27], [0.36, 0.07, 0.35], [-0.13, 0.05, 0.17], [0.2, 0.05, 0.19]].forEach(function (b) { box(b[0], 0, b[1], b[2], 'rgba(17,13,16,.8)'); windows(b[0], 0.03, b[1], b[2] - 0.04, 8, 18, 0.18, 0.22); });
    [[-0.085, 0.085, 0.2], [-0.073, 0.061, 0.27], [-0.061, 0.037, 0.31], [-0.05, 0.015, 0.345], [-0.0445, 0.004, 0.42]].forEach(function (b) { box(b[0], 0, b[1], b[2], 'rgba(23,18,21,.94)'); });
    windows(-0.073, 0.05, 0.061, 0.21, 6, 20, 0.22, 0.24); glow(-0.0425, 0.32, 0.05, '255,70,60', 0.35);

    function tank(x, y, w) {                                    // rooftop water tower
      g.fillStyle = '#070607'; g.fillRect(X(x), Y(y + w * 1.5), w * PX, w * PX);
      g.beginPath(); g.moveTo(X(x - w * 0.08), Y(y + w * 1.5)); g.lineTo(X(x + w / 2), Y(y + w * 1.95)); g.lineTo(X(x + w * 1.08), Y(y + w * 1.5)); g.fill();
      g.strokeStyle = '#070607'; g.lineWidth = 3; [0.08, 0.5, 0.92].forEach(function (k) { g.beginPath(); g.moveTo(X(x + w * k), Y(y + w * 0.5)); g.lineTo(X(x + w * k), Y(y)); g.stroke(); });
    }
    function escape(x, y, w, fl, n) {                           // iron fire escape
      g.strokeStyle = 'rgba(4,3,4,.95)';
      for (var i = 0; i < n; i++) {
        var a = y + i * fl; g.lineWidth = 4; g.beginPath(); g.moveTo(X(x), Y(a)); g.lineTo(X(x + w), Y(a)); g.stroke();
        g.lineWidth = 1.6; g.beginPath(); for (var k = 0; k <= 12; k++) { g.moveTo(X(x + w * k / 12), Y(a)); g.lineTo(X(x + w * k / 12), Y(a + fl * 0.3)); } g.moveTo(X(x), Y(a + fl * 0.3)); g.lineTo(X(x + w), Y(a + fl * 0.3)); g.stroke();
        if (i < n - 1) { g.lineWidth = 3; g.beginPath(); g.moveTo(X(x + w * (i % 2 ? 0.15 : 0.85)), Y(a)); g.lineTo(X(x + w * (i % 2 ? 0.85 : 0.15)), Y(a + fl)); g.stroke(); }
      }
    }
    // blocks on both sides, closer ones taller and darker
    [[-0.36, 0.16, 0.2, 7, 5], [-0.62, 0.27, 0.36, 9, 7], [-1.2, 0.6, 0.64, 12, 8], [0.4, 0.2, 0.23, 8, 5], [0.56, 0.24, 0.4, 7, 7], [0.76, 0.5, 0.64, 9, 8]].forEach(function (b, i) {
      box(b[0], 0, b[1], b[2], ['#171113', '#110d0f', '#0b0809', '#171113', '#110d0f', '#0b0809'][i % 6]);
      box(b[0] - 0.004, b[2] - 0.012, b[1] + 0.008, 0.012, '#070506'); windows(b[0], 0.075, b[1], b[2] - 0.1, b[3] * 2, b[4] * 2, i % 3 === 2 ? 0.1 : 0.17, 0.34);
      var n = 4 + i % 3; for (var k = 0; k < n; k++) if (R() < 0.62) { box(b[0] + (k + 0.08) * b[1] / n, 0.012, b[1] / n * 0.84, 0.042, R() < 0.4 ? 'rgba(170,30,34,.32)' : 'rgba(214,190,166,' + (0.06 + R() * 0.1) + ')'); }   // shop fronts
    });
    tank(-0.33, 0.2, 0.035); tank(-0.5, 0.36, 0.05); tank(0.47, 0.23, 0.035);
    escape(-0.8, 0.1, 0.15, 0.07, 7); escape(0.6, 0.1, 0.12, 0.053, 5);

    // red neon, the light everything borrows
    function neon(x, y, w, h, word, a) {
      glow(x + w / 2, y + h / 2, h * 0.95, '255,30,34', 0.34 * a); g.save(); g.shadowColor = 'rgba(255,24,30,.9)'; g.shadowBlur = 26;
      var tube = g.createLinearGradient(X(x), 0, X(x + w), 0); tube.addColorStop(0, 'rgba(150,12,20,' + a + ')'); tube.addColorStop(0.3, 'rgba(250,44,48,' + a + ')'); tube.addColorStop(0.7, 'rgba(250,44,48,' + a + ')'); tube.addColorStop(1, 'rgba(140,10,18,' + a + ')'); box(x, y, w, h, tube); g.restore(); g.fillStyle = 'rgba(20,3,5,.4)'; for (var e = 0; e < h * 62; e++) g.fillRect(X(x), Y(y + e / 62), w * PX, 2);
      if (word) { g.fillStyle = '#2a0507'; g.textAlign = 'center'; g.textBaseline = 'middle'; var n = word.length, fs = Math.min(w * PX * 0.98, h * PX / n * 0.96); g.font = '700 ' + fs + 'px Oswald, "Arial Narrow", Impact, sans-serif'; for (var i = 0; i < n; i++) g.fillText(word[i], X(x + w / 2), Y(y + h - (i + 0.5) * h / n)); }
    }
    neon(-0.575, 0.15, 0.052, 0.34, 'HOTEL', 0.96); neon(-0.57, 0.085, 0.04, 0.035, '', 0.8);
    neon(-0.205, 0.05, 0.022, 0.115, 'DELI', 0.95); neon(0.068, 0.035, 0.015, 0.09, 'BAR', 0.92);
    neon(0.505, 0.06, 0.02, 0.15, 'PIZZA', 0.75); neon(0.8, 0.19, 0.24, 0.24, '', 0.62); neon(0.69, 0.1, 0.022, 0.2, 'LIQUOR', 0.8);
    g.fillStyle = 'rgba(9,5,6,.9)'; for (var q = 0; q < 7; q++) g.fillRect(X(0.8 + q * 0.036), Y(0.43), 9, 0.24 * PX); g.fillRect(X(0.8), Y(0.32), 0.24 * PX, 9);
    neon(-0.93, 0.2, 0.03, 0.2, 'LOANS', 0.6);

    // street lamps
    function lamp(x, y, r) { glow(x, y, r * 9, '226,222,232', 0.32); glow(x, y, r * 3.2, '240,238,246', 0.75); g.fillStyle = '#fff'; g.beginPath(); g.arc(X(x), Y(y), r * PX, 0, 7); g.fill(); }
    g.strokeStyle = '#0a0809'; g.lineWidth = 5; g.beginPath(); g.moveTo(X(0.158), Y(0)); g.lineTo(X(0.158), Y(0.128)); g.stroke();
    lamp(0.158, 0.13, 0.0125); lamp(0.335, 0.4, 0.026); lamp(-0.285, 0.085, 0.006); lamp(0.03, 0.052, 0.0045); lamp(-0.02, 0.04, 0.003); lamp(-0.76, 0.3, 0.016);

    // the traffic light on its long arm, the walk signal, and the corner's street signs
    g.strokeStyle = '#080607'; g.lineCap = 'round'; g.lineWidth = 15; g.beginPath(); g.moveTo(X(0.615), Y(0)); g.lineTo(X(0.615), Y(0.3)); g.stroke();
    g.lineWidth = 8; g.beginPath(); g.moveTo(X(0.615), Y(0.25)); g.quadraticCurveTo(X(0.5), Y(0.276), X(0.235), Y(0.262)); g.stroke();
    [[0.245, 0.262], [0.47, 0.266]].forEach(function (p) {
      g.fillStyle = '#0b0809'; g.beginPath(); g.roundRect(X(p[0] - 0.017), Y(p[1] + 0.03), 34, 84, 7); g.fill();
      ['#ff2a26', '#241a10', '#0f2016'].forEach(function (col, i) { g.fillStyle = col; g.beginPath(); g.arc(X(p[0]), Y(p[1] + 0.017 - i * 0.026), 10, 0, 7); g.fill(); });
      glow(p[0], p[1] + 0.017, 0.1, '255,40,38', 0.7);
    });
    [['W 42 ST', 0.565, 0.232], ['BROADWAY', 0.665, 0.218]].forEach(function (t) { box(t[1] - 0.043, t[2] - 0.012, 0.086, 0.024, '#0d3a28'); g.fillStyle = 'rgba(232,240,234,.85)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 15px Arial, sans-serif'; g.fillText(t[0], X(t[1]), Y(t[2])); });
    g.fillStyle = '#0b0809'; g.fillRect(X(0.585), Y(0.125), 42, 40); g.fillStyle = '#ff5a30'; g.beginPath(); g.roundRect(X(0.585) + 13, Y(0.125) + 14, 16, 18, 4); g.fill(); [0, 1, 2, 3].forEach(function (i) { g.fillRect(X(0.585) + 13 + i * 4.3, Y(0.125) + 7, 3, 12); }); glow(0.606, 0.105, 0.05, '255,90,48', 0.4);
    // parked cars along the far kerb
    for (var k = 0; k < 17; k++) { var cx = -1.15 + k * 0.142 + R() * 0.03; if (Math.abs(cx - 0.03) < 0.1) continue; g.fillStyle = '#080607'; g.beginPath(); g.roundRect(X(cx), Y(0.02), 88, 22, 7); g.fill(); g.beginPath(); g.roundRect(X(cx) + 20, Y(0.034), 46, 20, 9); g.fill(); if (R() < 0.45) { glow(cx + 0.002, 0.012, 0.022, '255,40,36', 0.8); } }
    // low mist
    var m = g.createLinearGradient(0, Y(0.14), 0, BH); m.addColorStop(0, 'rgba(70,58,62,0)'); m.addColorStop(1, 'rgba(70,56,60,.4)'); g.fillStyle = m; g.fillRect(0, Y(0.14), BW, 0.14 * PX);
    return c;
  }

  // ------------------------------------------------------------ shaders
  var HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
  var HASH = 'float h1(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}\nfloat h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}\nfloat ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n';
  var QUAD = HEAD + 'out vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(v*2.-1.,0,1);}';
  var STREET = HEAD + HASH + `
in vec2 v; out vec4 o; uniform float uA,uF,uH,uT,uPx; uniform sampler2D uBg; uniform vec4 uCar[3];
vec3 city(vec2 p, float lod){
  vec2 q = vec2(p.x * ${(PX / BW).toFixed(5)} + .5, 1. - p.y * ${(PX / BH).toFixed(5)});
  vec3 c = textureLod(uBg, q, lod).rgb; c = c * c * 1.5;
  float soft = .000018 * exp2(lod);
  for (int i = 0; i < 3; i++) {                      // headlights a long way down the avenue
    vec4 k = uCar[i]; vec2 d = p - k.xy; d.x = abs(d.x) - k.z; float r = dot(d, d);
    c += k.w * vec3(1., .95, .88) * (k.z * k.z * .14 / (r + k.z * k.z * .1 + soft));
  }
  return c;
}
void main(){
  vec2 p = vec2((v.x * 2. - 1.) * uA, v.y * 2. - 1. - uH) / uF;
  vec3 c;
  if (p.y > 0.) {
    c = city(p, 2.) * .5 + city(p, 1.) * .5; c *= mix(vec3(1.), vec3(.62, .6, .62), smoothstep(.5, .0, max(c.r, c.g)));
    // steam from a manhole, and rain haze drifting past the lamps
    vec2 s = p - vec2(-.35, -.005); float up = s.y, wide = .012 + up * .28;
    float st = ns(vec2(s.x * 26. - up * 5., up * 22. - uT * .9)) * ns(vec2(s.x * 60. + 9., up * 46. - uT * 1.5)) * exp(-s.x * s.x / (wide * wide)) * smoothstep(-.006, .02, up) * exp(-up * 9.);
    c += st * vec3(.34, .2, .21);
    c *= .9 + .2 * ns(vec2(p.x * 5. + uT * .12, p.y * 9. + uT * .05));
  } else {
    float z = ${CAM.toFixed(3)} / max(-p.y, .0008), x = p.x * z, far = smoothstep(9., 45., z), px = z * z * uPx / uF;
    vec2 w = vec2(x, z);
    // painted bars, running a little askew, worn through by tyres
    float a = .2, bz = x * sin(a) + z * cos(a), bx = x * cos(a) - z * sin(a), e = .012 + px * .8, f = abs(fract(bz / 1.16) - .5) * 1.16;
    float bar = mix(smoothstep(.29 + e, .29 - e, f), .5, smoothstep(.35, 1., px));
    float grit = ns(w * 61.) * .5 + ns(w.yx * 143.) * .5, worn = ns(vec2(bx * 2.2, bz * 5.)) * .55 + ns(w * 17.) * .45; grit = mix(grit, .5, smoothstep(.01, .06, px));
    float crack = smoothstep(.0, .05, abs(ns(w * 3.1) - .5)) * smoothstep(.0, .035, abs(ns(w * 7.3 + 4.) - .5)); bar *= smoothstep(.3, .52, worn + .1) * (.35 + .95 * grit * grit * 2.) * mix(.45, 1., crack);
    // rain rings on the film of water
    vec2 n = vec2(0.);
    for (int k = 0; k < 2; k++) {
      float sc = k == 0 ? 5.5 : 9.; vec2 g = w * sc, id = floor(g); float r0 = h2(id + float(k) * 31.), life = fract(uT * (1.3 + r0) + r0 * 9.);
      vec2 d = fract(g) - vec2(.3 + .4 * h2(id + floor(uT * (1.3 + r0) + r0 * 9.)), .3 + .4 * h2(id.yx + 7.)); float l = length(d), ring = sin((l - life * .42) * 46.) * smoothstep(.09, 0., abs(l - life * .42)) * (1. - life);
      n += d / (l + .001) * ring;
    }
    n *= smoothstep(.09, .02, px) * .9;
    float wet = .35 + .65 * smoothstep(.3, .62, ns(w * .55 + 3.) * .7 + ns(w * 2.3) * .3);
    // the street upside down, pulled into long streaks and broken by the ripples
    float chop = (ns(vec2(x * 2.2 + 5., z * 8. / (1. + z * .06) + uT * .35)) - .5) + (ns(vec2(x * 5., z * 26. / (1. + z * .1) - uT * .5)) - .5) * .7;
    vec3 r = vec3(0.); float sum = 0., q = h2(gl_FragCoord.xy) - .5;
    for (int i = 0; i < 11; i++) {
      float u = (float(i) + .5 + q * .9) / 11., yy = -p.y * .5 + u * u * .62, wt = exp(-u * 2.1) * (.3 + u);
      r += min(city(vec2(p.x + (chop * .012 + n.x * .016) * (1. + u) + q * .004, yy + n.y * .05), 1.6 + u * 1.8), vec3(1.7)) * wt; sum += wt;
    }
    r /= sum; r = r * r * 1.5 + r * .55; r *= max(.12, 1. + chop * 2.4);
    float graz = .5 + .5 * smoothstep(-.6, -.02, p.y);
    c = vec3(.006, .0048, .0054) * (.5 + grit) + bar * (vec3(.05, .043, .045) + r * .2) * (1. - far);
    c += r * graz * wet * mix(1.7, .95, bar) * (.8 + .4 * grit);
    c += (n.x + n.y > .55 ? .035 : 0.) * (1. - far);
    c = mix(c, vec3(.02, .015, .0165) + r * .6, far * .75);
  }
  c += vec3(.032, .023, .025) * exp(-abs(p.y) * 17.);
  o = vec4(max(c, 0.), 1.);
}`;
  var PROJ = `uniform float uA,uF,uH,uT,uPix; vec4 proj(vec3 p){ return vec4(p.x * uF / uA, (p.y - ${CAM.toFixed(3)}) * uF + uH * p.z, 0., p.z); }
vec3 lampOn(vec2 s, out float amt){ // light in the air at a point on screen: two white lamps, red neon
  vec2 a = s - vec2(.158, .13), b = s - vec2(.335, .4), r = s - vec2(-.55, .3), q = s - vec2(-.195, .1), t = s - vec2(.245, .275);
  float w = .0035 / (dot(a, a) + .006) + .012 / (dot(b, b) + .02), d = .009 / (dot(r, r) + .03) + .0028 / (dot(q, q) + .008) + .0016 / (dot(t, t) + .005);
  amt = w + d; return (vec3(.92, .9, .95) * w + vec3(1., .16, .16) * d) / (amt + .001); }
`;
  var WALKER = HEAD + HASH + PROJ + `
layout(location=0) in vec4 d; uniform highp sampler2D uB; uniform float uRow,uVis,uOn,uUmb,uCoat,uSeed,uZ,uMir; out vec4 vC;
vec4 bone(int i, int k){ return texelFetch(uB, ivec2(i * 2 + k, int(uRow)), 0); }
void main(){
  int b = int(d.x + .5); float u = d.y, r1 = d.z, r2 = d.w, t = uT + uSeed;
  float r3 = h1(r1 * 917. + r2 * 311. + u * 57.), r4 = h1(r2 * 733. + u * 419.), sgn = r3 < .5 ? -1. : 1.;
  vec4 A = bone(b, 0), B = bone(b, 1); vec3 R = bone(19, 0).xyz, Fw = vec3(-R.z, 0., R.x), eye = vec3(0., ${CAM.toFixed(3)}, 0.);
  vec3 p, n = vec3(0.); float hot = 1., big = 1., red = .13, bounce = 0., life = fract(t * (1.1 + r4 * 1.3) + r1 * 7.), dead = 0.;
  vec3 view = normalize(mix(A.xyz, B.xyz, .5) - eye), side = normalize(cross(vec3(0., 1., 0.), view));
  if (b == 10) {                                        // head: rain lands on the crown, the face stays open
    float a = u < .74 ? mix(-.25, 3.39, u / .74) : mix(-1.35, 4.5, (u - .74) / .26);
    n = side * cos(a) + vec3(0., 1., 0.) * sin(a); p = A.xyz + side * cos(a) * A.w * 1.08 + vec3(0., 1., 0.) * sin(a) * B.w;
    bounce = smoothstep(.1, .8, sin(a)); hot = .75 + .75 * bounce; if (sin(a) < -.2) red = .75;
  } else if (b == 16) {                                 // umbrella
    if (uUmb < .5) dead = 1.;
    vec3 ax = normalize(B.xyz - A.xyz), s2 = normalize(cross(ax, view)), f2 = cross(s2, ax); float rad = B.w;
    if (u < .42) { float a = (r1 * 2. - 1.) * 1.02; float q = sin(a) / sin(1.02); p = B.xyz + s2 * q * rad - ax * (1. - cos(a)) * .52; n = normalize(ax * cos(a) + s2 * sin(a)); bounce = .9; hot = 1.25; }
    else if (u < .6) { float a = r1 * 6.2832, sc = 1. - .055 * abs(sin(a * 4.)); p = B.xyz + (s2 * cos(a) + f2 * sin(a)) * rad * sc - ax * (.248 - .03 * abs(sin(a * 4.))); n = ax; hot = .8; }
    else if (u < .86) {                                 // water running off the rib tips
      float a = floor(r1 * 8.) / 8. * 6.2832 + .39, fall = fract(t * .9 + r2 * 3. + floor(r1 * 8.) * .37); p = B.xyz + (s2 * cos(a) + f2 * sin(a)) * rad - ax * .25; p.y -= 2.4 * fall * fall; p += (vec3(r3, r4, r2) - .5) * .012; hot = .85 * step(0., p.y); }
    else if (u < .92) { p = mix(A.xyz, B.xyz, r1); hot = .5; }
    else { float a = r1 * 3.1416; p = B.xyz + s2 * (r2 * 2. - 1.) * rad * .8 - ax * .16 * r2; hot = .3; n = ax; bounce = .4; }
  } else if (b >= 17) {                                 // the splash where a foot came down
    float age = A.w, a = r1 * 6.2832, sp = .25 + r2 * .75; p = vec3(A.x, 0., A.z) + vec3(cos(a), 0., sin(a) * .8) * (.05 + sp * age * .55); p.y = max(0., sp * age * 1.25 - age * age * 4.4) * r3; hot = 1.5 * exp(-age * 4.5) * step(age, .8);
  } else {
    float run = b == 7 || b == 8 ? u : fract(u + t * (.05 + .16 * r4) * step(.45, r2)); // beads slide down the limb
    vec3 c = mix(A.xyz, B.xyz, run), ax = normalize(B.xyz - A.xyz); vec3 s1 = cross(ax, normalize(c - eye)); s1 = length(s1) < .05 ? side : normalize(s1);
    float rad = mix(A.w, B.w, run); n = s1 * sgn;
    if (b == 6 || b == 15) { rad *= length(vec2(dot(s1, R), dot(s1, Fw) * (b == 6 ? .68 : .9))); if (b == 6) rad *= 1. - .16 * sin(run * 3.14) ; }
    if (b == 7 || b == 8) { n = vec3(0., 1., 0.); rad = .05; bounce = .95; hot = 1.35; }
    if (b == 15) { if (uCoat < .5) dead = 1.; if (u > .72) { float a = r1 * 6.2832; c = B.xyz; n = normalize(R * cos(a) + Fw * sin(a) * .9); rad = B.w * .98; hot = .8; } }
    if (b == 0 || b == 3) { if (uCoat > .5 && run < .85) dead = 1.; }
    if (b == 2 || b == 5) { hot = 1.3; if (n.y > 0.) bounce = .35; }
    if (b == 12 || b == 14) { bounce = .3; hot = 1.15; }
    if (b == 9) { red = .85; hot = .8; }
    if (uUmb > .5 && b < 15 && b > 5) { bounce *= .15; hot *= .62; }
    p = c + n * rad;
    p += ax * (r4 - .5) * .02;
  }
  p += n * (r2 * r2 * r2 * r2 * .045 - .002) + (vec3(r4, r3, r1) - .5) * .011;
  if (bounce > 0. && r3 < .7 * bounce + .12) {          // drops that hit and jump
    vec3 j = n * .55 + vec3(r1 - .5, .6 + r2, r4 - .5) * 1.1; p += (j * life - vec3(0., 3.4, 0.) * life * life) * .24 * (.4 + bounce); hot *= 1. - life * .8;
  }
  // washed in from the top down, washed away as falling drops
  float shown = 1.;
  if (uOn > .5) shown = smoothstep(0., .22, uVis * 1.5 - (1. - clamp(p.y / 2., 0., 1.)) - r2 * .28);
  else { float g = max(0., (1. - uVis) * 1.5 - r4 * .75); p.y -= g * g * 3.6; p.xz += (vec2(r1, r3) - .5) * g * .35; shown = p.y < .01 ? 0. : 1. - smoothstep(.25, .85, g); p.y = max(p.y, 0.); }
  float tw = h1(floor(t * (5. + r1 * 7.)) * 3.7 + r2 * 551.); hot *= .22 + 1.5 * tw * tw * tw; hot *= .6 + .75 * ns(vec2(u * 9. + float(b) * 5., t * .7 + sgn * 3.));
  if (uMir > .5) { p.y = -p.y; p.x += (h1(r1 * 77. + floor(t * 9.)) - .5) * .05; hot *= .17 * step(.35, r3); }
  gl_Position = proj(p); float amt; vec3 l = lampOn(vec2(p.x, p.y - ${CAM.toFixed(3)}) / p.z, amt);
  vec3 col = mix(vec3(.86, .85, .9), vec3(1., .1, .12), step(r4, red) * (red > .5 ? .9 : .75)); col = mix(col, l, .4 * min(1., amt)); hot *= .7 + .55 * min(1.4, amt);
  hot *= mix(1., .75, smoothstep(5., 24., uZ)); float s = uPix * (.004 + .0078 * r1 * r1 * r1) * uF * .5 / p.z * big; float keep = clamp(s / 1.25, .22, 1.);
  gl_PointSize = max(1.25, s); vC = vec4(col * hot * shown * keep * 1.5, 1.);
  if (dead > .5 || shown <= 0. || p.z < .3) gl_Position = vec4(2., 2., 2., 1.);
}`;
  var DOT = HEAD + 'in vec4 vC;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;o=vec4(vC.rgb*smoothstep(1.15,.25,length(q)),0.);}';
  var RAIN = HEAD + HASH + PROJ + `
out vec2 q; out vec3 c; uniform float uN;
void main(){
  float i = float(gl_InstanceID), a = h1(i + .5), b = h1(i * 1.7 + 9.), k = h1(i * 2.3 + 41.), z = 1.1 + 24. * a * a, top = z * (1. - uH) / uF + ${CAM.toFixed(3)} + .3, span = top + .4;
  float fall = uT * (6.2 + k * 1.6) / span + b, y = top - fract(fall) * span, x = (h1(i * 3.1 + floor(fall) * 1.31) * 2. - 1.) * (z * uA / uF + .8), len = .1 + .16 * k;
  q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec3 p = vec3(x + (q.y - .5) * len * .07, y + q.y * len, z);
  float amt; vec3 l = lampOn(vec2(p.x, p.y - ${CAM.toFixed(3)}) / z, amt);
  gl_Position = proj(p); float w = max(1.1, uPix * .0016 * uF * .5 / z); gl_Position.x += (q.x - .5) * 2. * w / (uPix * uA) * z;
  c = mix(vec3(.55, .52, .56), l, min(1., amt * .8)) * (.1 + .5 * min(1.5, amt)) * (.25 + .9 * k * k) * min(1., uPix * .0016 * uF * .5 / z / 1.1 + .55) * step(0., y + len);
}`;
  var STREAK = HEAD + 'in vec2 q;in vec3 c;out vec4 o;void main(){o=vec4(c*sin(q.y*3.1416)*(1.-abs(q.x*2.-1.)*.5),0.);}';
  // drops striking the road: a tiny crown that jumps and dies
  var SPLASH = HEAD + HASH + PROJ + `out vec4 vC;
void main(){ int m = gl_VertexID % 5; float i = float(gl_VertexID / 5), r = h1(i * 1.3 + 3.), k = fract(uT * (1.8 + r) + r * 5.), c = floor(uT * (1.8 + r) + r * 5.), z = 1.7 + 15. * pow(h1(i * 2.1 + c * .7), 1.7), a = float(m) * 1.257 + r * 6.;
  vec3 p = vec3((h1(i * 3.3 + c * 1.9) * 2. - 1.) * (z * uA / uF + .3), 0., z) + vec3(cos(a), 0., sin(a)) * k * .06; p.y = max(0., k * .19 - k * k * .2) * (.5 + .5 * h1(i + float(m))); float amt; vec3 l = lampOn(vec2(p.x, .06 - p.y) / z, amt);
  gl_Position = proj(p); gl_PointSize = clamp(uPix * .0032 * uF * .5 / z, 1., 5.); vC = vec4(mix(vec3(.6), l, .5) * (.16 + .3 * min(amt, 1.2)) * (1. - k), 1.); }`;
  var BLUR = HEAD + 'in vec2 v;out vec4 o;uniform sampler2D uS;uniform vec2 uD;uniform float uK;void main(){vec3 c=vec3(0);float s=0.;for(int i=-6;i<=6;i++){float w=exp(-float(i*i)*.075);vec3 q=texture(uS,v+uD*float(i)).rgb;c+=max(q-uK,0.)*w;s+=w;}o=vec4(c/s,1);}';
  var FINAL = HEAD + HASH + `in vec2 v; out vec4 o; uniform sampler2D uS,uG,uG2; uniform float uT; uniform vec2 uR;
void main(){ vec3 c = texture(uS, v).rgb + texture(uG, v).rgb * .75 + texture(uG2, v).rgb * .85; vec2 q = v * 2. - 1.; c *= 1. - .2 * dot(q, q);
  c = 1. - exp(-c * 1.55); c = pow(c, vec3(1. / 1.95)); c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.06); c += (h2(gl_FragCoord.xy + fract(uT * 13.7) * 400.) - .5) * .032; o = vec4(c, 1); }`;

  // ------------------------------------------------------------ setup
  function program(gl, vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (q) { var s = gl.createShader(q[0]); gl.shaderSource(s, q[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name; u[nm.replace('[0]', '')] = gl.getUniformLocation(p, nm); }
    return { p: p, u: u };
  }
  function setup() {
    var c = document.createElement('canvas'), gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) { dead = true; return null; }
    if (!clips) decode();
    c.addEventListener('webglcontextlost', function () { S = null; });      // start again with a new one
    var s = { c: c, gl: gl, hdr: !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) };
    s.street = program(gl, QUAD, STREET); s.walker = program(gl, WALKER, DOT); s.rain = program(gl, RAIN, STREAK); s.splash = program(gl, SPLASH, DOT); s.blur = program(gl, QUAD, BLUR); s.fin = program(gl, QUAD, FINAL);
    s.none = gl.createVertexArray(); s.vao = gl.createVertexArray(); gl.bindVertexArray(s.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, dropList(), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    s.bg = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, s.bg); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, paint()); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    s.bt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, s.bt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    s.cars = [0, 1, 2].map(function (i) { return { t: i * 9 + 3, len: rr(13, 20) }; });
    return s;
  }
  function target(gl, w, h, hdr) {
    var t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, hdr ? gl.RGBA16F : gl.RGBA8, w, h, 0, gl.RGBA, hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (q) { gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t: t, f: f, w: w, h: h };
  }
  function size(w, h) {
    var gl = S.gl; (S.rt || []).forEach(function (r) { gl.deleteTexture(r.t); gl.deleteFramebuffer(r.f); });
    S.c.width = w; S.c.height = h; var a = Math.max(2, w >> 2), b = Math.max(2, h >> 2), d = Math.max(2, w >> 4), e = Math.max(2, h >> 4);
    S.rt = [[w, h], [a, b], [a, b], [d, e], [d, e]].map(function (q) { return target(gl, q[0], q[1], S.hdr); });
  }

  // ------------------------------------------------------------ one frame
  function draw(g, W, H, dt, speed) {
    if (dead) return false;
    if (!S) { try { S = setup(); } catch (e) { dead = true; if (window.console) console.error('Rain Walkers', e); } if (!S) return false; }
    var gl = S.gl, k = Math.min(1, Math.sqrt(2.2e6 / (W * H))), w = Math.max(2, Math.round(W * k)), h = Math.max(2, Math.round(H * k)), i;
    if (S.c.width !== w || S.c.height !== h || !S.rt) size(w, h);
    var asp = w / h, tall = Math.max(0, Math.min(1, (1.25 - asp) / 0.7)); S.asp = asp; S.f = 2.02 - 0.3 * tall;
    var hz = 0.1 + 0.02 * tall;
    if (!S.people || S.tall !== asp < 0.8) { S.tall = asp < 0.8; S.people = crowd(); S.B = null; }
    dt = Math.min(0.05, dt) * speed; now += dt;
    var P = S.people, B = S.B || (S.B = new Float32Array(P.length * BONES * 8));
    for (i = 0; i < P.length; i++) { step(P[i], dt); bones(P[i], B, i * BONES * 8, dt); }
    var sway = Math.sin(now * 0.21) * 0.0025, bob = Math.sin(now * 0.33) * 0.0015;     // someone standing still, breathing

    function use(q) { gl.useProgram(q.p); var u = q.u; gl.uniform1f(u.uA, asp); gl.uniform1f(u.uF, S.f); gl.uniform1f(u.uH, hz + bob); gl.uniform1f(u.uT, now); if (u.uPix) gl.uniform1f(u.uPix, h); return u; }
    function tex(u, t, n) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, n); }
    function into(r) { gl.bindFramebuffer(gl.FRAMEBUFFER, r ? r.f : null); gl.viewport(0, 0, r ? r.w : w, r ? r.h : h); }

    into(S.rt[0]); gl.disable(gl.BLEND); gl.bindVertexArray(S.none);
    var u = use(S.street); gl.uniform1f(u.uPx, 2 / h); tex(u.uBg, S.bg, 0);
    var cars = []; S.cars.forEach(function (c) {
      c.t += dt; if (c.t > c.len) { c.t = -rr(1, 7); c.len = rr(13, 20); }
      var q = Math.max(0, c.t / c.len), z = 90 - 62 * q, on = c.t < 0 ? 0 : Math.min(1, q * 5) * Math.min(1, (1 - q) * 4); cars.push(0.03 + sway + (0.4 + q * 2) / z, 0.55 / z, 0.72 / z, on * 0.55);
    });
    gl.uniform4fv(u.uCar, cars); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); var area = Math.min(1, w * h / 1e6);
    use(S.splash); gl.drawArrays(gl.POINTS, 0, 5 * Math.round(500 + 500 * area));
    gl.bindVertexArray(S.vao); u = use(S.walker);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S.bt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, BONES * 2, P.length, 0, gl.RGBA, gl.FLOAT, B); gl.uniform1i(u.uB, 0);
    P.forEach(function (p, j) {
      if (p.vis <= 0) return;
      gl.uniform1f(u.uRow, j); gl.uniform1f(u.uVis, p.vis); gl.uniform1f(u.uOn, p.on ? 1 : 0); gl.uniform1f(u.uUmb, p.umb ? 1 : 0); gl.uniform1f(u.uCoat, p.coat ? 1 : 0); gl.uniform1f(u.uSeed, p.seed); gl.uniform1f(u.uZ, p.z);
      var n = Math.min(POINTS, Math.round(h * S.f / p.z * 21) + 380);              // closer walkers catch more rain
      gl.uniform1f(u.uMir, 1); gl.drawArrays(gl.POINTS, 0, n >> 1); gl.uniform1f(u.uMir, 0); gl.drawArrays(gl.POINTS, 0, n);
    });
    gl.bindVertexArray(S.none); use(S.rain); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round((2600 + 3600 * area) * Math.min(1.3, 0.45 + asp * 0.45)));
    gl.disable(gl.BLEND);

    function blur(from, to, dx, dy, cut) { into(to); var q = S.blur.u; gl.useProgram(S.blur.p); tex(q.uS, from.t, 0); gl.uniform2f(q.uD, dx / from.w, dy / from.h); gl.uniform1f(q.uK, cut); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    var r = S.rt; blur(r[0], r[1], 2.2, 0, 0.3); blur(r[1], r[2], 0, 1, 0); blur(r[2], r[3], 2, 0, 0); blur(r[3], r[4], 0, 1.2, 0);
    into(null); u = use(S.fin); tex(u.uS, r[0].t, 0); tex(u.uG, r[2].t, 1); tex(u.uG2, r[4].t, 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (gl.isContextLost()) return true;
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true; g.drawImage(S.c, 0, 0, W, H);
    return true;
  }
  window.RainroomWalkers = { draw: draw, people: function () { return S && S.people; } };
})();
