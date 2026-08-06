/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Song } from './types';

// Helper function to remove Vietnamese accents for fuzzy searching
export function removeVietnameseAccents(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
}

export const songsCatalog: Song[] = [
  {
    id: "10001",
    title: "Cơn Mưa Ngang Qua",
    artist: "Sơn Tùng M-TP",
    genre: "Nhạc Trẻ",
    duration: 110,
    lyricsVietnameseTitleUnsigned: "con mua ngang qua",
    lyrics: [
      { text: "Cơn mưa ngang qua vội vàng nén sâu những nỗi đau", time: 5, endTime: 10, words: [
        { text: "Cơn ", time: 5.0, duration: 0.5 },
        { text: "mưa ", time: 5.5, duration: 0.5 },
        { text: "ngang ", time: 6.0, duration: 0.5 },
        { text: "qua ", time: 6.5, duration: 0.5 },
        { text: "vội ", time: 7.0, duration: 0.5 },
        { text: "vàng ", time: 7.5, duration: 0.5 },
        { text: "nén ", time: 8.0, duration: 0.5 },
        { text: "sâu ", time: 8.5, duration: 0.5 },
        { text: "những ", time: 9.0, duration: 0.5 },
        { text: "nỗi ", time: 9.5, duration: 0.3 },
        { text: "đau ", time: 9.8, duration: 0.2 }
      ]},
      { text: "Cơn mưa ngang qua vội vàng xóa đi những thông tin", time: 10, endTime: 15, words: [
        { text: "Cơn ", time: 10.0, duration: 0.5 },
        { text: "mưa ", time: 10.5, duration: 0.5 },
        { text: "ngang ", time: 11.0, duration: 0.5 },
        { text: "qua ", time: 11.5, duration: 0.5 },
        { text: "vội ", time: 12.0, duration: 0.5 },
        { text: "vàng ", time: 12.5, duration: 0.5 },
        { text: "xóa ", time: 13.0, duration: 0.5 },
        { text: "đi ", time: 13.5, duration: 0.5 },
        { text: "những ", time: 14.0, duration: 0.5 },
        { text: "thông ", time: 14.5, duration: 0.3 },
        { text: "tin ", time: 14.8, duration: 0.2 }
      ]},
      { text: "Vì ta đã xa nhau, yêu thương giờ trôi mau", time: 15, endTime: 20, words: [
        { text: "Vì ", time: 15.0, duration: 0.5 },
        { text: "ta ", time: 15.5, duration: 0.5 },
        { text: "đã ", time: 16.0, duration: 0.5 },
        { text: "xa ", time: 16.5, duration: 0.5 },
        { text: "nhau, ", time: 17.0, duration: 0.8 },
        { text: "yêu ", time: 17.8, duration: 0.4 },
        { text: "thương ", time: 18.2, duration: 0.4 },
        { text: "giờ ", time: 18.6, duration: 0.4 },
        { text: "trôi ", time: 19.0, duration: 0.5 },
        { text: "mau ", time: 19.5, duration: 0.5 }
      ]},
      { text: "Hạt mưa rơi rơi rơi, lòng anh thêm chơi vơi", time: 20, endTime: 25, words: [
        { text: "Hạt ", time: 20.0, duration: 0.5 },
        { text: "mưa ", time: 20.5, duration: 0.5 },
        { text: "rơi ", time: 21.0, duration: 0.4 },
        { text: "rơi ", time: 21.4, duration: 0.4 },
        { text: "rơi, ", time: 21.8, duration: 0.8 },
        { text: "lòng ", time: 22.6, duration: 0.4 },
        { text: "anh ", time: 23.0, duration: 0.4 },
        { text: "thêm ", time: 23.4, duration: 0.4 },
        { text: "chơi ", time: 23.8, duration: 0.6 },
        { text: "vơi ", time: 24.4, duration: 0.6 }
      ]},
      { text: "Em đi qua kìa em đi thật rồi", time: 25, endTime: 30 },
      { text: "Để lại đâm khát khao riêng anh một góc tối", time: 30, endTime: 35 },
      { text: "Nhìn mưa rơi, nhớ em khôn nguôi", time: 35, endTime: 40 },
      { text: "Cơn mưa ơi hãy xóa đi hình bóng em thôi!", time: 40, endTime: 48 },
      { text: "(Nhạc nền dạo chơi - Solo Saxophone)", time: 48, endTime: 60 },
      { text: "Khóc làm chi, buồn làm gì khi tình đã phai", time: 60, endTime: 66 },
      { text: "Đã xa rồi những tháng ngày ngọt ngào êm ái", time: 66, endTime: 72 },
      { text: "Bước đi thôi, xóa tên anh, quên anh đi người ơi", time: 72, endTime: 78 },
      { text: "Từ nay đôi ta hai lối đi riêng biệt đời đời...", time: 78, endTime: 86 },
      { text: "Cơn mưa chiều lạnh lùng sẽ làm em ấm áp hơn", time: 86, endTime: 92 },
      { text: "Hãy quên anh và mỉm cười đón hạnh phúc mới!", time: 92, endTime: 100 },
      { text: "Hát thật to lên: Ú ô ú ô...", time: 100, endTime: 110 }
    ],
    melodyNotes: [
      { pitch: "E4", time: 5.0, duration: 0.4 },
      { pitch: "G4", time: 5.5, duration: 0.4 },
      { pitch: "A4", time: 6.0, duration: 0.4 },
      { pitch: "B4", time: 6.5, duration: 0.4 },
      { pitch: "A4", time: 7.0, duration: 0.4 },
      { pitch: "G4", time: 7.5, duration: 0.4 },
      { pitch: "E4", time: 8.0, duration: 0.4 },
      { pitch: "D4", time: 8.5, duration: 0.4 },
      { pitch: "E4", time: 9.0, duration: 0.8 },
      { pitch: "E4", time: 10.0, duration: 0.4 },
      { pitch: "G4", time: 10.5, duration: 0.4 },
      { pitch: "A4", time: 11.0, duration: 0.4 },
      { pitch: "B4", time: 11.5, duration: 0.4 },
      { pitch: "A4", time: 12.0, duration: 0.4 },
      { pitch: "G4", time: 12.5, duration: 0.4 },
      { pitch: "E4", time: 13.0, duration: 0.4 },
      { pitch: "D4", time: 13.5, duration: 0.4 },
      { pitch: "E4", time: 14.0, duration: 0.8 },
    ]
  },
  {
    id: "10002",
    title: "Em Đồng Ý (I Do)",
    artist: "Đức Phúc x 911",
    genre: "Nhạc Trẻ",
    duration: 95,
    lyricsVietnameseTitleUnsigned: "em dong y i do",
    lyrics: [
      { text: "I'll be by your side, till the day I die", time: 4, endTime: 9, words: [
        { text: "I'll ", time: 4.0, duration: 0.4 },
        { text: "be ", time: 4.4, duration: 0.4 },
        { text: "by ", time: 4.8, duration: 0.4 },
        { text: "your ", time: 5.2, duration: 0.4 },
        { text: "side, ", time: 5.6, duration: 0.8 },
        { text: "till ", time: 6.4, duration: 0.4 },
        { text: "the ", time: 6.8, duration: 0.4 },
        { text: "day ", time: 7.2, duration: 0.4 },
        { text: "I ", time: 7.6, duration: 0.4 },
        { text: "die ", time: 8.0, duration: 1.0 }
      ]},
      { text: "I'll be waiting till I hear you say, I Do", time: 9, endTime: 15, words: [
        { text: "I'll ", time: 9.0, duration: 0.4 },
        { text: "be ", time: 9.4, duration: 0.4 },
        { text: "waiting ", time: 9.8, duration: 0.8 },
        { text: "till ", time: 10.6, duration: 0.4 },
        { text: "I ", time: 11.0, duration: 0.4 },
        { text: "hear ", time: 11.4, duration: 0.4 },
        { text: "you ", time: 11.8, duration: 0.4 },
        { text: "say, ", time: 12.2, duration: 0.8 },
        { text: "I ", time: 13.0, duration: 0.6 },
        { text: "Do ", time: 13.6, duration: 1.4 }
      ]},
      { text: "Từ giây phút đầu tiên, anh biết trọn đời yêu em", time: 15, endTime: 21, words: [
        { text: "Từ ", time: 15.0, duration: 0.4 },
        { text: "giây ", time: 15.4, duration: 0.4 },
        { text: "phút ", time: 15.8, duration: 0.4 },
        { text: "đầu ", time: 16.2, duration: 0.4 },
        { text: "tiên, ", time: 16.6, duration: 1.0 },
        { text: "anh ", time: 17.6, duration: 0.4 },
        { text: "biết ", time: 18.0, duration: 0.4 },
        { text: "trọn ", time: 18.4, duration: 0.4 },
        { text: "đời ", time: 18.8, duration: 0.4 },
        { text: "yêu ", time: 19.2, duration: 0.6 },
        { text: "em ", time: 19.8, duration: 1.2 }
      ]},
      { text: "Và anh sẽ hứa suốt kiếp chở che cho em bình yên", time: 21, endTime: 28 },
      { text: "Hãy để anh quỳ xuống, trao em chiếc nhẫn lấp lánh", time: 28, endTime: 34 },
      { text: "Và nói rằng: Làm vợ anh nhé em yêu vô ngần!", time: 34, endTime: 41 },
      { text: "Được đi bên nhau, vui buồn sướng khổ chia nhau", time: 41, endTime: 48 },
      { text: "Mái tóc xanh này, nay mai sẽ bạc trắng theo thời gian", time: 48, endTime: 55 },
      { text: "Anh vẫn yêu em, tình này đậm sâu thăng hoa", time: 55, endTime: 61 },
      { text: "Yes, I Do! Suốt đời này chỉ yêu mình em thôi!", time: 61, endTime: 70 }
    ],
    melodyNotes: [
      { pitch: "C4", time: 4.0, duration: 0.5 },
      { pitch: "E4", time: 4.5, duration: 0.5 },
      { pitch: "G4", time: 5.0, duration: 0.5 },
      { pitch: "C5", time: 5.5, duration: 1.0 },
      { pitch: "B4", time: 6.5, duration: 0.5 },
      { pitch: "A4", time: 7.0, duration: 0.5 },
      { pitch: "G4", time: 7.5, duration: 1.0 },
    ]
  },
  {
    id: "10003",
    title: "Trống Cơm",
    artist: "Dân ca Việt Nam",
    genre: "Dân Ca",
    duration: 65,
    lyricsVietnameseTitleUnsigned: "trong com",
    lyrics: [
      { text: "Tình bằng có cái trống cơm, khen ai khéo vỗ", time: 3, endTime: 8, words: [
        { text: "Tình ", time: 3.0, duration: 0.4 },
        { text: "bằng ", time: 3.4, duration: 0.4 },
        { text: "có ", time: 3.8, duration: 0.4 },
        { text: "cái ", time: 4.2, duration: 0.4 },
        { text: "trống ", time: 4.6, duration: 0.4 },
        { text: "cơm, ", time: 5.0, duration: 0.8 },
        { text: "khen ", time: 5.8, duration: 0.4 },
        { text: "ai ", time: 6.2, duration: 0.4 },
        { text: "khéo ", time: 6.6, duration: 0.4 },
        { text: "vỗ, ", time: 7.0, duration: 1.0 }
      ]},
      { text: "Ố mấy bông mà nên bông, ố mấy bông mà nên bông", time: 8, endTime: 14, words: [
        { text: "Ố ", time: 8.0, duration: 0.4 },
        { text: "mấy ", time: 8.4, duration: 0.4 },
        { text: "bông ", time: 8.8, duration: 0.6 },
        { text: "mà ", time: 9.4, duration: 0.4 },
        { text: "nên ", time: 9.8, duration: 0.4 },
        { text: "bông, ", time: 10.2, duration: 0.8 },
        { text: "ố ", time: 11.0, duration: 0.4 },
        { text: "mấy ", time: 11.4, duration: 0.4 },
        { text: "bông ", time: 11.8, duration: 0.6 },
        { text: "mà ", time: 12.4, duration: 0.4 },
        { text: "nên ", time: 12.8, duration: 1.2 }
      ]},
      { text: "Một bầy tang tình con xích điểu, ố mấy duyên tình ơi", time: 14, endTime: 20 },
      { text: "Ố mấy duyên tình ơi, có nhớ thương ai", time: 20, endTime: 25 },
      { text: "Duyên nợ tang tình con sông đổ, duyên nợ tang tình con sông đổ", time: 25, endTime: 31 },
      { text: "Tìm ai? Như cánh chim bay, tìm ai? Như cánh chim bay...", time: 31, endTime: 38 },
      { text: "Khen ai khéo vỗ trống cơm bừng vang tiếng cười vui!", time: 38, endTime: 46 },
      { text: "Khen ai khéo vỗ trông cơm bừng vang réo rắt vui!", time: 46, endTime: 55 }
    ],
    melodyNotes: [
      { pitch: "G4", time: 3.0, duration: 0.3 },
      { pitch: "G4", time: 3.3, duration: 0.3 },
      { pitch: "C5", time: 3.6, duration: 0.3 },
      { pitch: "C5", time: 3.9, duration: 0.3 },
      { pitch: "A4", time: 4.2, duration: 0.3 },
      { pitch: "G4", time: 4.5, duration: 0.3 },
      { pitch: "F4", time: 4.8, duration: 0.3 },
      { pitch: "G4", time: 5.1, duration: 0.6 },
    ]
  },
  {
    id: "10004",
    title: "Lòng Mẹ",
    artist: "Y Vân",
    genre: "Trữ Tình",
    duration: 120,
    lyricsVietnameseTitleUnsigned: "long me",
    lyrics: [
      { text: "Lòng Mẹ bao la như biển Thái Bình dạt dào", time: 5, endTime: 11, words: [
        { text: "Lòng ", time: 5.0, duration: 0.5 },
        { text: "Mẹ ", time: 5.5, duration: 0.5 },
        { text: "bao ", time: 6.0, duration: 0.5 },
        { text: "la ", time: 6.5, duration: 0.5 },
        { text: "như ", time: 7.0, duration: 0.5 },
        { text: "biển ", time: 7.5, duration: 0.5 },
        { text: "Thái ", time: 8.0, duration: 0.5 },
        { text: "Bình ", time: 8.5, duration: 0.5 },
        { text: "dạt ", time: 9.0, duration: 0.5 },
        { text: "dào ", time: 9.5, duration: 1.5 }
      ]},
      { text: "Tình Mẹ tha thiết như dòng suối hiền ngọt ngào", time: 11, endTime: 17, words: [
        { text: "Tình ", time: 11.0, duration: 0.5 },
        { text: "Mẹ ", time: 11.5, duration: 0.5 },
        { text: "tha ", time: 12.0, duration: 0.5 },
        { text: "thiết ", time: 12.5, duration: 0.5 },
        { text: "như ", time: 13.0, duration: 0.5 },
        { text: "dòng ", time: 13.5, duration: 0.5 },
        { text: "suối ", time: 14.0, duration: 0.5 },
        { text: "hiền ", time: 14.5, duration: 0.5 },
        { text: "ngọt ", time: 15.0, duration: 0.5 },
        { text: "ngào ", time: 15.5, duration: 1.5 }
      ]},
      { text: "Lời ru êm ái bồng bềnh như sóng ru đêm đông", time: 17, endTime: 23 },
      { text: "Thương con khôn xiết, trọn đời vì con tấm lòng mênh mông", time: 23, endTime: 30 },
      { text: "Mẹ yêu con, hi sinh tuổi xuân xanh trọn vẹn", time: 30, endTime: 37 },
      { text: "Mong con thơ lớn khôn hớn hở nụ cười trên môi", time: 37, endTime: 44 },
      { text: "Qua bao gió sương, vai gầy mẹ gánh phong trần gieo sầu", time: 44, endTime: 51 },
      { text: "Dù đời đổi thay, lòng Mẹ mãi vững muôn đời không phai!", time: 51, endTime: 60 }
    ],
    melodyNotes: [
      { pitch: "D4", time: 5.0, duration: 0.5 },
      { pitch: "F4", time: 5.5, duration: 0.5 },
      { pitch: "G4", time: 6.0, duration: 0.5 },
      { pitch: "A4", time: 6.5, duration: 1.0 },
      { pitch: "G4", time: 7.5, duration: 0.5 },
      { pitch: "F4", time: 8.0, duration: 0.5 },
      { pitch: "D4", time: 8.5, duration: 1.0 },
    ]
  },
  {
    id: "10005",
    title: "Như Có Bác Trong Ngày Đại Thắng",
    artist: "Phạm Tuyên",
    genre: "Nhạc Đỏ",
    duration: 80,
    lyricsVietnameseTitleUnsigned: "nhu co bac trong ngay dai thang",
    lyrics: [
      { text: "Như có Bác Hồ trong ngày vui đại thắng", time: 4, endTime: 9, words: [
        { text: "Như ", time: 4.0, duration: 0.4 },
        { text: "có ", time: 4.4, duration: 0.4 },
        { text: "Bác ", time: 4.8, duration: 0.4 },
        { text: "Hồ ", time: 5.2, duration: 0.4 },
        { text: "trong ", time: 5.6, duration: 0.4 },
        { text: "ngày ", time: 6.0, duration: 0.4 },
        { text: "vui ", time: 6.4, duration: 0.4 },
        { text: "đại ", time: 6.8, duration: 0.4 },
        { text: "thắng ", time: 7.2, duration: 1.8 }
      ]},
      { text: "Lời Bác nay đã thành chiến thắng huy hoàng", time: 9, endTime: 14, words: [
        { text: "Lời ", time: 9.0, duration: 0.4 },
        { text: "Bác ", time: 9.4, duration: 0.4 },
        { text: "nay ", time: 9.8, duration: 0.4 },
        { text: "đã ", time: 10.2, duration: 0.4 },
        { text: "thành ", time: 10.6, duration: 0.4 },
        { text: "chiến ", time: 11.0, duration: 0.4 },
        { text: "thắng ", time: 11.4, duration: 0.4 },
        { text: "huy ", time: 11.8, duration: 0.4 },
        { text: "hoàng ", time: 12.2, duration: 1.8 }
      ]},
      { text: "Ba mươi năm đấu tranh giành toàn vẹn non sông", time: 14, endTime: 19 },
      { text: "Ba mươi năm dân chủ cộng hòa kháng chiến thành công", time: 19, endTime: 24 },
      { text: "Việt Nam, Hồ Chí Minh! Việt Nam, Hồ Chí Minh!", time: 24, endTime: 30, words: [
        { text: "Việt ", time: 24.0, duration: 0.5 },
        { text: "Nam, ", time: 24.5, duration: 0.5 },
        { text: "Hồ ", time: 25.0, duration: 0.4 },
        { text: "Chí ", time: 25.4, duration: 0.4 },
        { text: "Minh! ", time: 25.8, duration: 0.8 },
        { text: "Việt ", time: 27.0, duration: 0.5 },
        { text: "Nam, ", time: 27.5, duration: 0.5 },
        { text: "Hồ ", time: 28.0, duration: 0.4 },
        { text: "Chí ", time: 28.4, duration: 0.4 },
        { text: "Minh! ", time: 28.8, duration: 1.2 }
      ]},
      { text: "Cờ sao bay phất phới khắp nơi tưng bừng pháo nổ", time: 30, endTime: 35 },
      { text: "Mừng non sông ấm no từ đây muôn triệu tiếng cười!", time: 35, endTime: 42 }
    ],
    melodyNotes: [
      { pitch: "C4", time: 4.0, duration: 0.4 },
      { pitch: "E4", time: 4.4, duration: 0.4 },
      { pitch: "G4", time: 4.8, duration: 0.4 },
      { pitch: "G4", time: 5.2, duration: 0.4 },
      { pitch: "A4", time: 5.6, duration: 0.4 },
      { pitch: "G4", time: 6.0, duration: 0.4 },
      { pitch: "E4", time: 6.4, duration: 0.4 },
      { pitch: "D4", time: 6.8, duration: 0.4 },
      { pitch: "C4", time: 7.2, duration: 0.8 },
    ]
  },
  {
    id: "10006",
    title: "Take Me To Your Heart",
    artist: "Michael Learns to Rock",
    genre: "US-UK",
    duration: 105,
    lyricsVietnameseTitleUnsigned: "take me to your heart",
    lyrics: [
      { text: "Hiding from the rain and snow, trying to forget but I won't let go", time: 4, endTime: 11 },
      { text: "Looking at a crowded street, listening to my own heart beat", time: 11, endTime: 18 },
      { text: "So many people all around the world, tell me where do I find someone like you girl", time: 18, endTime: 25 },
      { text: "Take me to your heart, take me to your soul", time: 25, endTime: 32 },
      { text: "Give me your hand before I'm old, show me what love is, haven't got a clue", time: 32, endTime: 39 },
      { text: "Show me that wonders can be true, they say nothing lasts forever, we're only here today", time: 39, endTime: 46 },
      { text: "Love is now or never, bring me far away, take me to your heart!", time: 46, endTime: 55 }
    ]
  },
  {
    id: "10007",
    title: "Đi Đu Đưa Đi",
    artist: "Bích Phương",
    genre: "Nhạc Trẻ",
    duration: 90,
    lyricsVietnameseTitleUnsigned: "di du dua di",
    lyrics: [
      { text: "Sầu thiên thu sầu đong nghẹt lối, có chút cô đơn tìm tới", time: 4, endTime: 10 },
      { text: "Nếu lúc này tâm tư bối rối, hãy ghé tai anh nói thầm vài câu thôi", time: 10, endTime: 16 },
      { text: "Lúc đi hết mình, lúc về hết buồn, chuyện gì cũng qua", time: 16, endTime: 22 },
      { text: "Đầu óc trống rỗng, âm nhạc ngập lòng xua tan lo toan!", time: 22, endTime: 28 },
      { text: "Đu đưa đi em ơi, đu đưa đi dập dìu thâu đêm", time: 28, endTime: 34 },
      { text: "Nhịp tim bùng nổ, ánh đèn mờ ảo thêm đắm say tình đầu", time: 34, endTime: 40 },
      { text: "Bây giờ không yêu thì khi nào yêu? Đến đây đi em đu đưa ngọt ngào!", time: 40, endTime: 48 }
    ]
  },
  {
    id: "10008",
    title: "Vợ Người Ta",
    artist: "Phan Mạnh Quỳnh",
    genre: "Nhạc Trẻ",
    duration: 100,
    lyricsVietnameseTitleUnsigned: "vo nguoi ta",
    lyrics: [
      { text: "Tấm thiệp hồng cầm tay, em dâng kính hai họ lạy mừng cười tươi", time: 5, endTime: 11 },
      { text: "Xe hoa xập xình đón dâu rộn ràng khắp lối, tiếng chúc câu cười giòn rực rỡ", time: 11, endTime: 17 },
      { text: "Giờ em đã pháo hồng vang trời, theo chồng bỏ cuộc chơi", time: 17, endTime: 23 },
      { text: "Lòng anh bỗng thấy nghẹn ngào, chúc phúc tình duyên bến bờ mong sầu thôi", time: 23, endTime: 30 },
      { text: "Đúng là vợ người ta! Đêm nay áo cưới tinh khôi vô ngần", time: 30, endTime: 37 },
      { text: "Làm vợ người ta! Anh thẫn thờ một góc buồn ngẩn ngơ khóc cười...", time: 37, endTime: 45 }
    ]
  },
  {
    id: "10009",
    title: "Anh Nhà Ở Đâu Thế?",
    artist: "AMEE ft. B Ray",
    genre: "Nhạc Trẻ",
    duration: 95,
    lyricsVietnameseTitleUnsigned: "anh nha o dau the",
    lyrics: [
      { text: "Anh nhà ở đâu thế? Cứ gieo dắt tương tư làm em thẫn thờ", time: 4, endTime: 10 },
      { text: "Bản đồ không lối thoát, em đi lạc vào bóng hình anh mơ!", time: 10, endTime: 16 },
      { text: "Anh có nhà hay chưa? Để em dọn hành lý vô ở chung nhà", time: 16, endTime: 22 },
      { text: "Đừng cứ hoài lẩn tránh, em yêu thẳng thắn chân tình đậm sâu nha!", time: 22, endTime: 28 },
      { text: "Chẳng phải là thả thính, đây là thông báo tỏ tình chính thức rồi!", time: 28, endTime: 35 },
      { text: "Ngại ngùng làm chi nữa, trao em cái gật đầu say đắm đi anh ơi!", time: 35, endTime: 43 }
    ]
  },
  {
    id: "10010",
    title: "Cháu Lên Ba",
    artist: "Kim Công",
    genre: "Nhạc Thiếu Nhi",
    duration: 50,
    lyricsVietnameseTitleUnsigned: "chau len ba",
    lyrics: [
      { text: "Cháu lên ba cháu đi mẫu giáo", time: 3, endTime: 7, words: [
        { text: "Cháu ", time: 3.0, duration: 0.5 },
        { text: "lên ", time: 3.5, duration: 0.5 },
        { text: "ba ", time: 4.0, duration: 0.5 },
        { text: "cháu ", time: 4.5, duration: 0.5 },
        { text: "đi ", time: 5.0, duration: 0.5 },
        { text: "mẫu ", time: 5.5, duration: 0.5 },
        { text: "giáo, ", time: 6.0, duration: 1.0 }
      ]},
      { text: "Cô thương cháu vì cháu không khóc nhè", time: 7, endTime: 11, words: [
        { text: "Cô ", time: 7.0, duration: 0.5 },
        { text: "thương ", time: 7.5, duration: 0.5 },
        { text: "cháu ", time: 8.0, duration: 0.5 },
        { text: "vì ", time: 8.5, duration: 0.5 },
        { text: "cháu ", time: 9.0, duration: 0.5 },
        { text: "không ", time: 9.5, duration: 0.5 },
        { text: "khóc ", time: 10.0, duration: 0.3 },
        { text: "nhè, ", time: 10.3, duration: 0.7 }
      ]},
      { text: "Không khóc nhè để mẹ trồng cây trái", time: 11, endTime: 15 },
      { text: "Ba vào nhà máy, ông bà cấy cày, vui cấy cày!", time: 15, endTime: 21 },
      { text: "Là lá la la, là lá la la!", time: 21, endTime: 28 }
    ],
    melodyNotes: [
      { pitch: "C4", time: 3.0, duration: 0.4 },
      { pitch: "E4", time: 3.5, duration: 0.4 },
      { pitch: "G4", time: 4.0, duration: 0.4 },
      { pitch: "G4", time: 4.5, duration: 0.4 },
      { pitch: "A4", time: 5.0, duration: 0.4 },
      { pitch: "G4", time: 5.5, duration: 0.4 },
      { pitch: "E4", time: 6.0, duration: 0.8 },
    ]
  }
];
