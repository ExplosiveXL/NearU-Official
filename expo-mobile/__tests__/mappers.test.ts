import {
  applyRatings,
  docToConversation,
  docToListing,
  docToMessage,
  docToReview,
  fileIdFromUrl,
  imageUrlFor,
  isLocalUri,
} from '../src/services/mappers';

describe('NearU Appwrite mappers', () => {
  const endpoint = 'https://nyc.cloud.appwrite.io/v1';
  const project = 'proj1';
  const bucket = 'listing-images';

  it('builds and parses Appwrite storage file URLs', () => {
    const url = imageUrlFor(endpoint, project, bucket, 'abc123');
    expect(url).toContain('/files/abc123/view');
    expect(fileIdFromUrl(url)).toBe('abc123');
    expect(isLocalUri('file:///tmp/photo.jpg')).toBe(true);
    expect(isLocalUri(url)).toBe(false);
  });

  it('maps listing docs and applies review rating averages', () => {
    const listing = docToListing(
      {
        $id: 'l1',
        $createdAt: '2026-01-01T00:00:00.000Z',
        $updatedAt: '2026-01-01T00:00:00.000Z',
        landlordId: 'u1',
        landlordName: 'Host',
        title: 'Test Room',
        price: 40000,
        currency: 'JMD',
        universityId: 'ncu',
        roomType: 'Single',
        propertyType: 'House',
        roomSize: 'Standard',
        isAvailable: true,
        status: 'published',
        amenities: ['Wi-Fi Included'],
        imageFileIds: ['img1'],
      },
      (id) => imageUrlFor(endpoint, project, bucket, id),
    );
    expect(listing.imageUrls).toHaveLength(1);

    const r1 = docToReview({
      $id: 'r1',
      $createdAt: '2026-01-02T00:00:00.000Z',
      $updatedAt: '2026-01-02T00:00:00.000Z',
      listingId: 'l1',
      reviewerId: 's1',
      reviewerName: 'Student',
      rating: 4,
      comment: 'Nice',
    });
    const r2 = docToReview({
      $id: 'r2',
      $createdAt: '2026-01-03T00:00:00.000Z',
      $updatedAt: '2026-01-03T00:00:00.000Z',
      listingId: 'l1',
      reviewerId: 's2',
      reviewerName: 'Student 2',
      rating: 5,
      comment: 'Great',
    });
    const rated = applyRatings([listing], { l1: [r1, r2] });
    expect(rated[0].ratingAvg).toBe(4.5);
    expect(rated[0].reviewCount).toBe(2);
  });

  it('maps conversation and message documents', () => {
    const msg = docToMessage({
      $id: 'm1',
      $createdAt: '2026-01-01T12:00:00.000Z',
      $updatedAt: '2026-01-01T12:00:00.000Z',
      conversationId: 'c1',
      senderId: 's1',
      senderName: 'Student',
      messageText: 'Hello!',
    });
    const conv = docToConversation(
      {
        $id: 'c1',
        $createdAt: '2026-01-01T12:00:00.000Z',
        $updatedAt: '2026-01-01T12:00:00.000Z',
        listingId: 'l1',
        listingTitle: 'Test Room',
        studentId: 's1',
        studentName: 'Student',
        landlordId: 'u1',
        landlordName: 'Host',
        lastMessage: 'Hello!',
      },
      [msg],
    );
    expect(conv.messages).toHaveLength(1);
    expect(conv.messages[0].messageText).toBe('Hello!');
  });
});
